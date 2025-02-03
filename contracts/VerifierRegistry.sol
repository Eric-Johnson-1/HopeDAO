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
    uint256 public constant VERIFICATION_REWARD = 100e18;
    uint256 public constant SLASH_AMOUNT = 500e18;
    uint256 public constant VERIFIERS_PER_CAMPAIGN = 3;
    IERC20 public immutable hopeToken;
    struct Verifier {
        uint256 staked; uint256 reputation; uint256 totalVerified;
        uint256 correctCount; uint64 joinedAt; uint64 unstakeRequestAt; bool isActive;
    }
    mapping(address => Verifier) public verifiers;
    address[] public activeVerifiers;
    mapping(address => uint256) private _activeVerifierIndex;
    uint256 public activeVerifierCount; uint256 public totalStaked;
    event VerifierRegistered(address indexed verifier, uint256 stakeAmount);
    event VerifierStakeIncreased(address indexed verifier, uint256 additional, uint256 total);
    event VerifierUnstakeRequested(address indexed verifier, uint256 unlockTime);
    event VerifierUnstaked(address indexed verifier, uint256 amount);
    event VerifierSlashed(address indexed verifier, uint256 amount, uint256 remaining);
    event VerifierRewarded(address indexed verifier, uint256 amount);
    event VerifierDeactivated(address indexed verifier, string reason);
    event ReputationUpdated(address indexed verifier, uint256 oldRep, uint256 newRep);
    error AlreadyRegistered(); error NotRegistered();
    error InsufficientStake(uint256 provided, uint256 required);
    error VerifierNotActive(); error UnstakeCooldownNotMet(uint256 unlockTime);
    error NoUnstakeRequest(); error ZeroAmount();
    constructor(IERC20 _token, address admin) { hopeToken = _token; _grantRole(DEFAULT_ADMIN_ROLE, admin); _grantRole(GOVERNANCE_ROLE, admin); }
    function register(uint256 amount) external nonReentrant {
        if (verifiers[msg.sender].isActive) revert AlreadyRegistered(); if (amount < MIN_STAKE) revert InsufficientStake(amount, MIN_STAKE);
        hopeToken.safeTransferFrom(msg.sender, address(this), amount);
        verifiers[msg.sender] = Verifier(amount, VerificationLib.MAX_REPUTATION / 2, 0, 0, uint64(block.timestamp), 0, true);
        _activeVerifierIndex[msg.sender] = activeVerifiers.length; activeVerifiers.push(msg.sender); activeVerifierCount++; totalStaked += amount;
        emit VerifierRegistered(msg.sender, amount);
    }
    function increaseStake(uint256 amount) external nonReentrant {
        if (!verifiers[msg.sender].isActive) revert VerifierNotActive(); if (amount == 0) revert ZeroAmount();
        hopeToken.safeTransferFrom(msg.sender, address(this), amount);
        verifiers[msg.sender].staked += amount; totalStaked += amount;
        emit VerifierStakeIncreased(msg.sender, amount, verifiers[msg.sender].staked);
    }
    function requestUnstake() external { if (!verifiers[msg.sender].isActive) revert VerifierNotActive(); verifiers[msg.sender].unstakeRequestAt = uint64(block.timestamp); emit VerifierUnstakeRequested(msg.sender, block.timestamp + UNSTAKE_COOLDOWN); }
    function unstake() external nonReentrant {
        Verifier storage v = verifiers[msg.sender]; if (v.unstakeRequestAt == 0) revert NoUnstakeRequest();
        if (block.timestamp < v.unstakeRequestAt + UNSTAKE_COOLDOWN) revert UnstakeCooldownNotMet(v.unstakeRequestAt + UNSTAKE_COOLDOWN);
        uint256 amount = v.staked; v.staked = 0; v.isActive = false; v.unstakeRequestAt = 0;
        _removeActiveVerifier(msg.sender); totalStaked -= amount; hopeToken.safeTransfer(msg.sender, amount); emit VerifierUnstaked(msg.sender, amount);
    }
    function slash(address verifier, uint256 amount) external onlyRole(GOVERNANCE_ROLE) nonReentrant {
        Verifier storage v = verifiers[verifier]; if (!v.isActive) revert VerifierNotActive();
        uint256 s = amount > v.staked ? v.staked : amount; v.staked -= s; totalStaked -= s;
        uint256 old = v.reputation; v.reputation = VerificationLib.updateReputation(v.reputation, false);
        emit ReputationUpdated(verifier, old, v.reputation);
        if (v.staked < MIN_STAKE) { v.isActive = false; _removeActiveVerifier(verifier); emit VerifierDeactivated(verifier, "Below minimum stake"); }
        hopeToken.safeTransfer(msg.sender, s); emit VerifierSlashed(verifier, s, v.staked);
    }
    function reward(address verifier) external onlyRole(GOVERNANCE_ROLE) {
        Verifier storage v = verifiers[verifier]; if (!v.isActive) revert VerifierNotActive();
        v.correctCount++; v.totalVerified++; uint256 old = v.reputation;
        v.reputation = VerificationLib.updateReputation(v.reputation, true);
        emit ReputationUpdated(verifier, old, v.reputation); emit VerifierRewarded(verifier, VERIFICATION_REWARD);
    }
    function _removeActiveVerifier(address v) internal {
        uint256 i = _activeVerifierIndex[v]; uint256 last = activeVerifiers.length - 1;
        if (i != last) { address l = activeVerifiers[last]; activeVerifiers[i] = l; _activeVerifierIndex[l] = i; }
        activeVerifiers.pop(); delete _activeVerifierIndex[v]; activeVerifierCount--;
    }
    function isActiveVerifier(address a) external view returns (bool) { return verifiers[a].isActive; }
    function getReputation(address v) external view returns (uint256) { return verifiers[v].reputation; }
    function getActiveVerifiers() external view returns (address[] memory) { return activeVerifiers; }
}
