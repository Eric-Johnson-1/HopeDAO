// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title VerificationLib
 * @author HopeDAO Team
 * @notice Library for verifier reputation scoring and verification logic.
 */
library VerificationLib {
    /// @notice Maximum reputation score a verifier can achieve
    uint256 public constant MAX_REPUTATION = 10_000;

    /// @notice Points awarded for a correct verification
    uint256 public constant CORRECT_VERIFICATION_POINTS = 100;

    /// @notice Points deducted for an incorrect verification (slashing)
    uint256 public constant INCORRECT_VERIFICATION_PENALTY = 500;

    /// @notice Minimum reputation to remain as an active verifier
    uint256 public constant MIN_ACTIVE_REPUTATION = 1_000;

    /// @notice Verification result from a single verifier
    struct VerificationResult {
        address verifier;       // Verifier address
        bool approved;          // Whether the verifier approved the campaign
        string evidenceURI;     // IPFS URI of the verification evidence / report
        uint64 timestamp;       // When the verification was submitted
    }

    /**
     * @notice Calculates the updated reputation after a verification outcome.
     * @param currentReputation The verifier's current reputation score.
     * @param wasCorrect Whether the verifier's decision aligned with the final outcome.
     * @return newReputation The updated reputation score.
     */
    function updateReputation(
        uint256 currentReputation,
        bool wasCorrect
    ) internal pure returns (uint256 newReputation) {
        if (wasCorrect) {
            newReputation = currentReputation + CORRECT_VERIFICATION_POINTS;
            if (newReputation > MAX_REPUTATION) {
                newReputation = MAX_REPUTATION;
            }
        } else {
            if (currentReputation > INCORRECT_VERIFICATION_PENALTY) {
                newReputation = currentReputation - INCORRECT_VERIFICATION_PENALTY;
            } else {
                newReputation = 0;
            }
        }
    }

    /**
     * @notice Determines if a verification quorum has been reached.
     * @param approvals Number of verifiers who approved.
     * @param rejections Number of verifiers who rejected.
     * @param requiredVerifiers Minimum total verifiers needed.
     * @return reached Whether quorum is reached.
     * @return approved Whether the outcome is approved.
     */
    function checkQuorum(
        uint256 approvals,
        uint256 rejections,
        uint256 requiredVerifiers
    ) internal pure returns (bool reached, bool approved) {
        uint256 total = approvals + rejections;
        reached = total >= requiredVerifiers;
        // 2/3 majority required for approval
        approved = reached && (approvals * 3 >= total * 2);
    }
}
