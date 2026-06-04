// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CourseMarketplace {
    address public owner;
    uint256 public courseCount;

    struct Course {
        uint256 id;
        string title;
        string shortDescription;
        uint256 priceWei;
        string imageCid;     
        string contentCid;   
        bool active;
    }

    struct Purchase {
        uint256 courseId;
        uint256 priceWei;
        uint256 purchasedAt;
    }

    mapping(uint256 => Course) public courses;
    mapping(address => mapping(uint256 => bool)) public ownedCourses;
    mapping(address => Purchase[]) public purchaseHistory;

    event CourseAdded(
        uint256 indexed courseId,
        string title,
        uint256 priceWei,
        string imageCid,
        string contentCid
    );

    event CoursePurchased(
        address indexed buyer,
        uint256 indexed courseId,
        uint256 priceWei,
        uint256 purchasedAt
    );

    event CourseStatusChanged(
        uint256 indexed courseId,
        bool active
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can do this");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function addCourse(
        string memory _title,
        string memory _shortDescription,
        uint256 _priceWei,
        string memory _imageCid,
        string memory _contentCid
    ) external onlyOwner {
        require(bytes(_title).length > 0, "Title is required");
        require(bytes(_shortDescription).length > 0, "Description is required");
        require(_priceWei > 0, "Price must be greater than 0");

        courseCount++;

        courses[courseCount] = Course({
            id: courseCount,
            title: _title,
            shortDescription: _shortDescription,
            priceWei: _priceWei,
            imageCid: _imageCid,
            contentCid: _contentCid,
            active: true
        });

        emit CourseAdded(
            courseCount,
            _title,
            _priceWei,
            _imageCid,
            _contentCid
        );
    }

    function setCourseActive(
        uint256 _courseId,
        bool _active
    ) external onlyOwner {
        require(_courseId > 0 && _courseId <= courseCount, "Invalid course ID");

        courses[_courseId].active = _active;

        emit CourseStatusChanged(_courseId, _active);
    }

    function buyCourse(uint256 _courseId) external payable {
        require(_courseId > 0 && _courseId <= courseCount, "Invalid course ID");

        Course memory course = courses[_courseId];

        require(course.active, "Course is not active");
        require(!ownedCourses[msg.sender][_courseId], "You already own this course");
        require(msg.value == course.priceWei, "Incorrect ETH amount");

        ownedCourses[msg.sender][_courseId] = true;

        purchaseHistory[msg.sender].push(
            Purchase({
                courseId: _courseId,
                priceWei: msg.value,
                purchasedAt: block.timestamp
            })
        );

        payable(owner).transfer(msg.value);

        emit CoursePurchased(
            msg.sender,
            _courseId,
            msg.value,
            block.timestamp
        );
    }

    function getAllCourses() external view returns (Course[] memory) {
        Course[] memory result = new Course[](courseCount);

        for (uint256 i = 1; i <= courseCount; i++) {
            result[i - 1] = courses[i];
        }

        return result;
    }

    function getMyCourses(address _user) external view returns (Course[] memory) {
        uint256 count = 0;

        for (uint256 i = 1; i <= courseCount; i++) {
            if (ownedCourses[_user][i]) {
                count++;
            }
        }

        Course[] memory result = new Course[](count);
        uint256 index = 0;

        for (uint256 i = 1; i <= courseCount; i++) {
            if (ownedCourses[_user][i]) {
                result[index] = courses[i];
                index++;
            }
        }

        return result;
    }

    function getPurchaseHistory(
        address _user
    ) external view returns (Purchase[] memory) {
        return purchaseHistory[_user];
    }

    function isOwnerOfCourse(
        address _user,
        uint256 _courseId
    ) external view returns (bool) {
        return ownedCourses[_user][_courseId];
    }

    function withdraw() external onlyOwner {
        payable(owner).transfer(address(this).balance);
    }
}