// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

library VerificationLib {
    uint256 public constant MAX_REPUTATION = 10_000;
    uint256 public constant CORRECT_VERIFICATION_POINTS = 100;
    uint256 public constant INCORRECT_VERIFICATION_PENALTY = 500;
    uint256 public constant MIN_ACTIVE_REPUTATION = 1_000;

    struct VerificationResult {
        address verifier;
        bool approved;
        string evidenceURI;
        uint64 timestamp;
    }

    function updateReputation(uint256 current, bool wasCorrect) internal pure returns (uint256) {
        if (wasCorrect) {
            uint256 r = current + CORRECT_VERIFICATION_POINTS;
            return r > MAX_REPUTATION ? MAX_REPUTATION : r;
        } else {
            return current > INCORRECT_VERIFICATION_PENALTY ? current - INCORRECT_VERIFICATION_PENALTY : 0;
        }
    }

    function checkQuorum(uint256 approvals, uint256 rejections, uint256 required) internal pure returns (bool reached, bool approved) {
        uint256 total = approvals + rejections;
        reached = total >= required;
        approved = reached && (approvals * 3 >= total * 2);
    }
}
