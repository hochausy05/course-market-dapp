import { network } from "hardhat";

async function main() {
  const connection = await network.connect();
  const { ethers } = connection;

  const contract = await ethers.deployContract("CourseMarketplace");
  await contract.waitForDeployment();

  console.log("CourseMarketplace deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});