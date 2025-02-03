// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./libraries/VerificationLib.sol";

contract VerifierRegistry is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");
    uint256 public constant MIN_STAKE = 5_000e18;
    uint256 public constant UNSTAKE_COOLDOWN = 7 days;
    IERC20 public immutable hopeToken;

    struct Verifier {
        uint256 staked; uint256 reputation; uint256 totalVerified;
        uint256 correctCount; uint64 joinedAt; uint64 unstakeRequestAt; bool isActive;
    }
    mapping(address => Verifier) public verifiers;
    address[] public activeVerifiers;
    mapping(address => uint256) private _activeVerifierIndex;
    uint256 public activeVerifierCount;
    uint256 public totalStaked;

    event VerifierRegistered(address indexed verifier, uint256 stakeAmount);
    event VerifierUnstakeRequested(address indexed verifier, uint256 unlockTime);
    event VerifierUnstaked(address indexed verifier, uint256 amount);
    error AlreadyRegistered();
    error InsufficientStake(uint256 provided, uint256 required);
    error VerifierNotActive();
    error UnstakeCooldownNotMet(uint256 unlockTime);
    error NoUnstakeRequest();

    constructor(IERC20 _token, address admin) {
        hopeToken = _token;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GOVERNANCE_ROLE, admin);
    }

    function register(uint256 amount) external nonReentrant {
        if (verifiers[msg.sender].isActive) revert AlreadyRegistered();
        if (amount < MIN_STAKE) revert InsufficientStake(amount, MIN_STAKE);
        hopeToken.safeTransferFrom(msg.sender, address(this), amount);
        verifiers[msg.sender] = Verifier(amount, VerificationLib.MAX_REPUTATION / 2, 0, 0, uint64(block.timestamp), 0, true);
        _activeVerifierIndex[msg.sender] = activeVerifiers.length;
        activeVerifiers.push(msg.sender);
        activeVerifierCount++;
        totalStaked += amount;
        emit VerifierRegistered(msg.sender, amount);
    }

    function requestUnstake() external {
        if (!verifiers[msg.sender].isActive) revert VerifierNotActive();
        verifiers[msg.sender].unstakeRequestAt = uint64(block.timestamp);
        emit VerifierUnstakeRequested(msg.sender, block.timestamp + UNSTAKE_COOLDOWN);
    }

    function unstake() external nonReentrant {
        Verifier storage v = verifiers[msg.sender];
        if (v.unstakeRequestAt == 0) revert NoUnstakeRequest();
        if (block.timestamp < v.unstakeRequestAt + UNSTAKE_COOLDOWN) revert UnstakeCooldownNotMet(v.unstakeRequestAt + UNSTAKE_COOLDOWN);
        uint256 amount = v.staked;
        v.staked = 0; v.isActive = false; v.unstakeRequestAt = 0;
        _removeActiveVerifier(msg.sender);
        totalStaked -= amount;
        hopeToken.safeTransfer(msg.sender, amount);
        emit VerifierUnstaked(msg.sender, amount);
    }

    function _removeActiveVerifier(address v) internal {
        uint256 i = _activeVerifierIndex[v];
        uint256 last = activeVerifiers.length - 1;
        if (i != last) { address l = activeVerifiers[last]; activeVerifiers[i] = l; _activeVerifierIndex[l] = i; }
        activeVerifiers.pop();
        delete _activeVerifierIndex[v];
        activeVerifierCount--;
    }

    function isActiveVerifier(address a) external view returns (bool) { return verifiers[a].isActive; }
    function getActiveVerifiers() external view returns (address[] memory) { return activeVerifiers; }
}
