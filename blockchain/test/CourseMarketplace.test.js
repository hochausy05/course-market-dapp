import { expect } from "chai";
import { network } from "hardhat";
import { parseEther, formatEther } from "ethers";

describe("CourseMarketplace", function () {
  let ethers;
  let marketplace;
  let owner;
  let user1;
  let user2;

  const courseTitle = "Blockchain Co Ban";
  const courseDescription = "Khoa hoc gioi thieu ve blockchain";
  const coursePrice = parseEther("0.01");
  const imageCid = "QmImageCID";
  const contentCid = "QmContentCID";

  beforeEach(async function () {
    const connection = await network.connect();
    ethers = connection.ethers;

    [owner, user1, user2] = await ethers.getSigners();

    const CourseMarketplace = await ethers.getContractFactory(
      "CourseMarketplace"
    );

    marketplace = await CourseMarketplace.deploy();
    await marketplace.waitForDeployment();
  });

  it("Should set deployer as owner", async function () {
    expect(await marketplace.owner()).to.equal(owner.address);  
  });

  it("Owner should add a course successfully", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    const courses = await marketplace.getAllCourses();

    expect(courses.length).to.equal(1);
    expect(courses[0].title).to.equal(courseTitle);
    expect(courses[0].shortDescription).to.equal(courseDescription);
    expect(courses[0].priceWei).to.equal(coursePrice);
    expect(courses[0].imageCid).to.equal(imageCid);
    expect(courses[0].contentCid).to.equal(contentCid);
    expect(courses[0].active).to.equal(true);
  });

  it("Non-owner should not add a course", async function () {
    await expect(
      marketplace
        .connect(user1)
        .addCourse(
          courseTitle,
          courseDescription,
          coursePrice,
          imageCid,
          contentCid
        )
    ).to.be.revertedWith("Only owner can do this");
  });

  it("User should buy a course with correct ETH amount", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    await marketplace.connect(user1).buyCourse(1, {
      value: coursePrice,
    });

    const myCourses = await marketplace.getMyCourses(user1.address);

    expect(myCourses.length).to.equal(1);
    expect(myCourses[0].title).to.equal(courseTitle);
  });

  it("User should not buy a course with incorrect ETH amount", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    const wrongPrice = parseEther("0.005");

    await expect(
      marketplace.connect(user1).buyCourse(1, {
        value: wrongPrice,
      })
    ).to.be.revertedWith("Incorrect ETH amount");
  });

  it("User should not buy the same course twice", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    await marketplace.connect(user1).buyCourse(1, {
      value: coursePrice,
    });

    await expect(
      marketplace.connect(user1).buyCourse(1, {
        value: coursePrice,
      })
    ).to.be.revertedWith("You already own this course");
  });

  it("Owner should deactivate and activate a course", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    await marketplace.setCourseActive(1, false);

    let courses = await marketplace.getAllCourses();
    expect(courses[0].active).to.equal(false);

    await marketplace.setCourseActive(1, true);

    courses = await marketplace.getAllCourses();
    expect(courses[0].active).to.equal(true);
  });

  it("User should not buy inactive course", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    await marketplace.setCourseActive(1, false);

    await expect(
      marketplace.connect(user1).buyCourse(1, {
        value: coursePrice,
      })
    ).to.be.revertedWith("Course is not active");
  });

  it("Owner should receive ETH after user buys course", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);

    await marketplace.connect(user1).buyCourse(1, {
      value: coursePrice,
    });

    const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);

    expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(coursePrice);
  });

  it("Should save purchase history after buying course", async function () {
    await marketplace.addCourse(
      courseTitle,
      courseDescription,
      coursePrice,
      imageCid,
      contentCid
    );

    await marketplace.connect(user1).buyCourse(1, {
      value: coursePrice,
    });

    const history = await marketplace.getPurchaseHistory(user1.address);

    expect(history.length).to.equal(1);
    expect(history[0].courseId).to.equal(1n);
    expect(history[0].priceWei).to.equal(coursePrice);
  });
});