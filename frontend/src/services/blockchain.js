import { ethers } from "ethers";
import contractJson from "../abi/CourseMarketplace.json";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const GANACHE_CHAIN_ID = import.meta.env.VITE_GANACHE_CHAIN_ID;

function checkContractAddress() {
  console.log("CONTRACT_ADDRESS =", CONTRACT_ADDRESS);

  if (!CONTRACT_ADDRESS) {
    throw new Error("Thiếu VITE_CONTRACT_ADDRESS trong frontend/.env");
  }

  if (!ethers.isAddress(CONTRACT_ADDRESS)) {
    throw new Error("VITE_CONTRACT_ADDRESS không hợp lệ: " + CONTRACT_ADDRESS);
  }
}

export async function getBrowserProvider() {
  if (!window.ethereum) {
    throw new Error("Chưa cài MetaMask");
  }

  return new ethers.BrowserProvider(window.ethereum);
}

export async function connectWallet() {
  const provider = await getBrowserProvider();

  await provider.send("eth_requestAccounts", []);

  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  const balance = await provider.getBalance(address);

  if (Number(network.chainId) !== Number(GANACHE_CHAIN_ID)) {
    throw new Error("MetaMask đang không ở mạng Ganache 1337");
  }

  return {
    provider,
    signer,
    address,
    balanceEth: ethers.formatEther(balance),
  };
}

export async function getContract(withSigner = false) {
  checkContractAddress();

  const provider = await getBrowserProvider();
  const signer = withSigner ? await provider.getSigner() : null;

  return new ethers.Contract(
    CONTRACT_ADDRESS,
    contractJson.abi,
    withSigner ? signer : provider
  );
}

export async function loadCourses() {
  const contract = await getContract(false);
  return await contract.getAllCourses();
}

export async function buyCourse(courseId, priceWei) {
  const contract = await getContract(true);
  const tx = await contract.buyCourse(courseId, { value: priceWei });
  await tx.wait();
  return tx;
}

export async function getMyCourses(userAddress) {
  const contract = await getContract(false);
  return await contract.getMyCourses(userAddress);
}

export async function getPurchaseHistory(userAddress) {
  const contract = await getContract(false);
  return await contract.getPurchaseHistory(userAddress);
}

export async function addCourse(data) {
  const contract = await getContract(true);

  const tx = await contract.addCourse(
    data.title,
    data.shortDescription,
    data.priceWei,
    data.imageCid,
    data.contentCid
  );

  await tx.wait();
  return tx;
}

export async function getOwner() {
  const contract = await getContract(false);
  return await contract.owner();
}

export async function getEthTransactions(currentAddress) {
  const contract = await getContract(false);
  const ownerAddress = await contract.owner();

  const filter = contract.filters.CoursePurchased();
  const events = await contract.queryFilter(filter, 0, "latest");

  return events
    .map((event) => {
      const buyer = event.args.buyer;
      const courseId = event.args.courseId;
      const priceWei = event.args.priceWei;
      const purchasedAt = event.args.purchasedAt;

      const isBuyer = buyer.toLowerCase() === currentAddress.toLowerCase();

      const isOwner =
        ownerAddress.toLowerCase() === currentAddress.toLowerCase();

      if (!isBuyer && !isOwner) {
        return null;
      }

      return {
        type: isOwner ? "receive" : "send",
        from: buyer,
        to: ownerAddress,
        courseId,
        priceWei,
        purchasedAt,
        txHash: event.transactionHash,
      };
    })
    .filter(Boolean)
    .reverse();
}

export async function setCourseActive(courseId, active) {
  const contract = await getContract(true);

  const tx = await contract.setCourseActive(courseId, active);

  await tx.wait();

  return tx;
}