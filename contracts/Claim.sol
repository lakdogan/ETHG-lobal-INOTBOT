// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Claim {
    mapping(address => bool) public hasClaimed;

    event RewardClaimed(address indexed account);

    function claim() external {
        require(!hasClaimed[msg.sender], "Already claimed");
        hasClaimed[msg.sender] = true;
        emit RewardClaimed(msg.sender);
    }
}
