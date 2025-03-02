// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title QuadraticFunding
 * @author HopeDAO Team
 * @notice Library for computing Quadratic Funding (QF) matching amounts.
 * @dev Implements the CLR (Capital-constrained Liberal Radicalism) mechanism:
 *      Match_i = (sum(sqrt(c_ij)))^2 - sum(c_ij)
 *      where c_ij is the contribution from donor j to project i.
 *      This amplifies projects with broad community support over those with few large donors.
 */
library QuadraticFunding {
    /// @notice Precision multiplier for fixed-point square root calculations (18 decimals)
    uint256 internal constant PRECISION = 1e18;

    /// @notice Thrown when the matching pool doesn't have enough funds
    error InsufficientMatchingPool(uint256 totalNeeded, uint256 poolSize);

    /// @notice Thrown when no contributions are provided
    error EmptyContributions();

    /**
     * @notice Calculates the raw quadratic funding match for a single project.
     * @param contributions Array of individual contribution amounts.
     * @return matchAmount The calculated QF match amount.
     */
    function calculateMatch(uint256[] memory contributions) internal pure returns (uint256 matchAmount) {
        if (contributions.length == 0) revert EmptyContributions();

        uint256 sumOfSqrts = 0;
        uint256 sumOfContributions = 0;

        for (uint256 i = 0; i < contributions.length; i++) {
            if (contributions[i] > 0) {
                sumOfSqrts += sqrt(contributions[i] * PRECISION);
                sumOfContributions += contributions[i];
            }
        }
}
}
