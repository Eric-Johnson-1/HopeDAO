// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

library QuadraticFunding {
    uint256 internal constant PRECISION = 1e18;
    error EmptyContributions();

    function calculateMatch(uint256[] memory contribs) internal pure returns (uint256) {
        if (contribs.length == 0) revert EmptyContributions();
        uint256 sumSqrt = 0;
        uint256 sumC = 0;
        for (uint256 i = 0; i < contribs.length; i++) {
            if (contribs[i] > 0) {
                sumSqrt += sqrt(contribs[i] * PRECISION);
                sumC += contribs[i];
            }
        }
        uint256 sq = (sumSqrt * sumSqrt) / PRECISION;
        return sq > sumC ? sq - sumC : 0;
    }

    function sqrt(uint256 x) internal pure returns (uint256 y) {
        if (x == 0) return 0;
        if (x <= 3) return 1;
        y = x;
        uint256 z = (x + 1) / 2;
        while (z < y) { y = z; z = (x / z + z) / 2; }
    }
}
