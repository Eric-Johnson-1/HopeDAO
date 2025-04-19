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

        // (sum(sqrt(c)))^2 / PRECISION - sum(c)
        uint256 squaredSum = (sumOfSqrts * sumOfSqrts) / PRECISION;
        matchAmount = squaredSum > sumOfContributions ? squaredSum - sumOfContributions : 0;
    }

    /**
     * @notice Distributes a matching pool across multiple projects using QF.
     * @param projectContributions Array of contribution arrays for each project.
     * @param matchingPool Total available matching funds.
     * @return allocations Array of matching amounts allocated to each project.
     */
    function distributeMatchingPool(
        uint256[][] memory projectContributions,
        uint256 matchingPool
    ) internal pure returns (uint256[] memory allocations) {
        uint256 projectCount = projectContributions.length;
        allocations = new uint256[](projectCount);

        // Calculate raw matches for each project
        uint256 totalRawMatch = 0;
        uint256[] memory rawMatches = new uint256[](projectCount);

        for (uint256 i = 0; i < projectCount; i++) {
            if (projectContributions[i].length > 0) {
                rawMatches[i] = calculateMatch(projectContributions[i]);
                totalRawMatch += rawMatches[i];
            }
        }

        // Normalize allocations to fit within the matching pool
        if (totalRawMatch > 0) {
            for (uint256 i = 0; i < projectCount; i++) {
                allocations[i] = (rawMatches[i] * matchingPool) / totalRawMatch;
            }
        }
    }

    /**
     * @notice Integer square root using Babylonian method (Newton's method).
     * @param x The input value.
     * @return y The integer square root of x.
     */
    function sqrt(uint256 x) internal pure returns (uint256 y) {
        if (x == 0) return 0;
        if (x <= 3) return 1;

        y = x;
        uint256 z = (x + 1) / 2;
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
    }
}
