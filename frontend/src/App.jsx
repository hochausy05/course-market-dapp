import { useEffect, useState } from "react";
import { ethers } from "ethers";
import "./App.css";
import {
  connectWallet,
  loadCourses,
  addCourse,
  buyCourse,
  getMyCourses,
  getPurchaseHistory,
  getOwner,
  getEthTransactions,
  setCourseActive,
} from "./services/blockchain";
import { uploadFileToIPFS } from "./services/ipfs";

const IPFS_GATEWAY =
  import.meta.env.VITE_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs/";

function App() {
  const [activePage, setActivePage] = useState("home");
  const [wallet, setWallet] = useState(null);
  const [owner, setOwner] = useState("");
  const [courses, setCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [history, setHistory] = useState([]);
  const [ethTransactions, setEthTransactions] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [addingCourse, setAddingCourse] = useState(false);
  const [buyingCourseId, setBuyingCourseId] = useState(null);
  const [updatingCourseId, setUpdatingCourseId] = useState(null);
  const [searchKeyword, setSearchKeyword] = useState("");

  const [form, setForm] = useState({
    title: "",
    shortDescription: "",
    priceEth: "",
    imageFile: null,
    contentFile: null,
  });

  const isAdmin =
    wallet && owner && wallet.address.toLowerCase() === owner.toLowerCase();

  const activeCourseCount = courses.filter((course) => course.active).length;

  const totalRevenueWei = ethTransactions
    .filter((tx) => tx.type === "receive")
    .reduce((total, tx) => total + tx.priceWei, 0n);

  const totalRevenueEth = ethers.formatEther(totalRevenueWei);

  const visibleCourses = isAdmin
    ? courses
    : courses.filter((course) => course.active);

  const filteredCourses = visibleCourses.filter((course) => {
    const keyword = searchKeyword.toLowerCase();

    return (
      course.title.toLowerCase().includes(keyword) ||
      course.shortDescription.toLowerCase().includes(keyword)
    );
  });

  function shortAddress(address) {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  function getIpfsUrl(cid) {
    if (!cid) return "";
    return `${IPFS_GATEWAY}${cid}`;
  }

  function isOwned(courseId) {
    return myCourses.some((course) => Number(course.id) === Number(courseId));
  }

  async function handleConnect() {
    try {
      const data = await connectWallet();
      setWallet(data);
      await fetchMyCourses(data.address);
      await fetchPurchaseHistory(data.address);
      await fetchEthTransactions(data.address);
    } catch (err) {
      alert(err.message);
    }
  }

  async function fetchCourses() {
    try {
      setLoadingCourses(true);
      const data = await loadCourses();
      setCourses(data);
    } catch (err) {
      console.error(err);
      alert("Không tải được danh sách khóa học");
    } finally {
      setLoadingCourses(false);
    }
  }

  async function fetchMyCourses(address) {
    try {
      const data = await getMyCourses(address);
      setMyCourses(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchPurchaseHistory(address) {
    try {
      const data = await getPurchaseHistory(address);
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchEthTransactions(address) {
    try {
      const data = await getEthTransactions(address);
      setEthTransactions(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchOwner() {
    try {
      const ownerAddress = await getOwner();
      setOwner(ownerAddress);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddCourse(e) {
    e.preventDefault();

    if (!wallet) {
      alert("Hãy connect ví trước");
      return;
    }

    if (!form.title || !form.shortDescription || !form.priceEth) {
      alert("Vui lòng nhập đầy đủ tên, mô tả và giá");
      return;
    }

    if (!form.imageFile) {
      alert("Vui lòng chọn ảnh khóa học");
      return;
    }

    if (!form.contentFile) {
      alert("Vui lòng chọn tài liệu khóa học");
      return;
    }

    try {
      setAddingCourse(true);

      const uploadResult = await uploadFileToIPFS(form.imageFile);
      const imageCid = uploadResult.cid;

      const contentUpload = await uploadFileToIPFS(form.contentFile);
      const contentCid = contentUpload.cid;

      const tx = await addCourse({
        title: form.title,
        shortDescription: form.shortDescription,
        priceWei: ethers.parseEther(form.priceEth),
        imageCid,
        contentCid,
      });

      alert(`Thêm khóa học thành công\nTx Hash: ${tx.hash}`);

      setForm({
        title: "",
        shortDescription: "",
        priceEth: "",
        imageFile: null,
        contentFile: null,
      });

      await fetchCourses();
      setActivePage("courses");
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Thêm khóa học thất bại");
    } finally {
      setAddingCourse(false);
    }
  }

  async function handleBuyCourse(course) {
    if (!wallet) {
      alert("Hãy connect ví trước");
      return;
    }

    if (!course.active) {
      alert("Khóa học này hiện đang bị ẩn");
      return;
    }

    try {
      setBuyingCourseId(Number(course.id));
      const tx = await buyCourse(course.id, course.priceWei);

      alert(`Mua khóa học thành công\nTx Hash: ${tx.hash}`);

      await fetchCourses();
      await fetchMyCourses(wallet.address);
      await fetchPurchaseHistory(wallet.address);
      await fetchEthTransactions(wallet.address);
      setActivePage("my-courses");
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Mua khóa học thất bại");
    } finally {
      setBuyingCourseId(null);
    }
  }

  async function handleToggleCourseActive(course) {
    if (!wallet) {
      alert("Hãy connect ví trước");
      return;
    }

    if (!isAdmin) {
      alert("Chỉ admin mới được bật/tắt khóa học");
      return;
    }

    const nextActive = !course.active;
    const confirmMessage = nextActive
      ? `Bạn có chắc muốn HIỆN lại khóa học "${course.title}" không?`
      : `Bạn có chắc muốn ẨN khóa học "${course.title}" không?`;

    const ok = window.confirm(confirmMessage);

    if (!ok) return;

    try {
      setUpdatingCourseId(Number(course.id));

      const tx = await setCourseActive(course.id, nextActive);

      alert(
        `${nextActive ? "Hiện lại" : "Ẩn"} khóa học thành công\nTx Hash: ${tx.hash
        }`
      );

      await fetchCourses();

      if (wallet) {
        await fetchMyCourses(wallet.address);
        await fetchPurchaseHistory(wallet.address);
        await fetchEthTransactions(wallet.address);
      }
    } catch (err) {
      console.error(err);
      alert(err.reason || err.message || "Cập nhật trạng thái khóa học thất bại");
    } finally {
      setUpdatingCourseId(null);
    }
  }

  useEffect(() => {
    fetchCourses();
    fetchOwner();

    if (!window.ethereum) return;

    const handleAccountsChanged = () => {
      window.location.reload();
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand" onClick={() => setActivePage("home")}>
          <span className="brand-icon">🔑</span>
          <div>
            <h1>KeyCourse</h1>
            <p>Blockchain Course Marketplace</p>
          </div>
        </div>

        <nav className="nav-links">
          <button
            className={activePage === "home" ? "active" : ""}
            onClick={() => setActivePage("home")}
          >
            Trang chủ
          </button>
          <button
            className={activePage === "courses" ? "active" : ""}
            onClick={() => setActivePage("courses")}
          >
            Các khóa học
          </button>
          <button
            className={activePage === "my-courses" ? "active" : ""}
            onClick={() => setActivePage("my-courses")}
          >
            Khóa học của tôi
          </button>

          {isAdmin && (
            <button
              className={activePage === "admin" ? "active" : ""}
              onClick={() => setActivePage("admin")}
            >
              Quản trị
            </button>
          )}
        </nav>

        <div className="wallet-box">
          {wallet ? (
            <div className="wallet-info">
              <span>{shortAddress(wallet.address)}</span>
              <small>{Number(wallet.balanceEth).toFixed(4)} ETH</small>
            </div>
          ) : (
            <button className="primary-btn" onClick={handleConnect}>
              Kết nối ví
            </button>
          )}
        </div>
      </header>

      <main className="container">
        {activePage === "home" && (
          <>
            <section className="hero-section">
              <div className="hero-content">
                <span className="badge">Powered by Ganache, MetaMask & IPFS</span>
                <h2>Mua bán khóa học trực tuyến bằng blockchain</h2>
                <p>
                  KeyCourse là DApp cho phép admin đăng khóa học, lưu tài liệu
                  lên IPFS và người dùng mua khóa học bằng ETH thông qua
                  MetaMask.
                </p>

                <div className="hero-actions">
                  <button
                    className="primary-btn large"
                    onClick={() => setActivePage("courses")}
                  >
                    Xem khóa học
                  </button>

                  {!wallet && (
                    <button className="ghost-btn large" onClick={handleConnect}>
                      Connect MetaMask
                    </button>
                  )}
                </div>
              </div>

              <div className="hero-card">
                <div className="stat-card">
                  <span>{courses.length}</span>
                  <p>Tổng khóa học</p>
                </div>
                <div className="stat-card">
                  <span>{myCourses.length}</span>
                  <p>Khóa đã mua</p>
                </div>
                <div className="stat-card">
                  <span>{history.length}</span>
                  <p>Giao dịch của tôi</p>
                </div>
              </div>
            </section>

            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Khóa học nổi bật</h2>
                  <p>Một số khóa học đang có trên marketplace.</p>
                </div>
                <button
                  className="ghost-btn"
                  onClick={() => setActivePage("courses")}
                >
                  Xem tất cả
                </button>
              </div>

              <CourseGrid
                courses={(isAdmin ? courses : courses.filter((course) => course.active)).slice(
                  0,
                  3
                )}
                loadingCourses={loadingCourses}
                isOwned={isOwned}
                getIpfsUrl={getIpfsUrl}
                handleBuyCourse={handleBuyCourse}
                buyingCourseId={buyingCourseId}
              />
            </section>
          </>
        )}

        {activePage === "courses" && (
          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Các khóa học</h2>
                <p>Danh sách khóa học được lưu trên smart contract.</p>
              </div>

              <button className="ghost-btn" onClick={fetchCourses}>
                Tải lại
              </button>
            </div>

            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm khóa học theo tên hoặc mô tả..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
              />
            </div>

            <CourseGrid
              courses={filteredCourses}
              loadingCourses={loadingCourses}
              isOwned={isOwned}
              getIpfsUrl={getIpfsUrl}
              handleBuyCourse={handleBuyCourse}
              buyingCourseId={buyingCourseId}
            />
          </section>
        )}

        {activePage === "my-courses" && (
          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Khóa học của tôi</h2>
                <p>Các khóa học ví của bạn đã mua thành công.</p>
              </div>

              {wallet && (
                <button
                  className="ghost-btn"
                  onClick={() => {
                    fetchMyCourses(wallet.address);
                    fetchPurchaseHistory(wallet.address);
                    fetchEthTransactions(wallet.address);
                  }}
                >
                  Tải lại
                </button>
              )}
            </div>

            {!wallet && (
              <div className="empty-box">
                <h3>Bạn chưa kết nối ví</h3>
                <p>Hãy kết nối MetaMask để xem khóa học đã mua.</p>
                <button className="primary-btn" onClick={handleConnect}>
                  Kết nối ví
                </button>
              </div>
            )}

            {wallet && myCourses.length === 0 && (
              <div className="empty-box">
                <h3>Bạn chưa mua khóa học nào</h3>
                <p>Hãy chọn một khóa học và thanh toán bằng ETH.</p>
                <button
                  className="primary-btn"
                  onClick={() => setActivePage("courses")}
                >
                  Đi đến khóa học
                </button>
              </div>
            )}

            {wallet && myCourses.length > 0 && (
              <div className="course-grid">
                {myCourses.map((course) => (
                  <div className="course-card" key={course.id.toString()}>
                    {course.imageCid && (
                      <img
                        src={getIpfsUrl(course.imageCid)}
                        alt={course.title}
                        className="course-image"
                      />
                    )}

                    <div className="course-body">
                      <span className="status success">Đã sở hữu</span>
                      <h3>{course.title}</h3>
                      <p>{course.shortDescription}</p>

                      <div className="course-footer">
                        <strong>
                          {ethers.formatEther(course.priceWei)} ETH
                        </strong>

                        {course.contentCid && (
                          <a
                            className="primary-btn small"
                            href={getIpfsUrl(course.contentCid)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Xem tài liệu
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <EthTransactionHistory transactions={ethTransactions} />
            <TransactionHistory history={history} />
          </section>
        )}

        {activePage === "admin" && isAdmin && (
          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Quản trị khóa học</h2>
                <p>Chỉ ví owner của smart contract mới thấy trang này.</p>
              </div>
            </div>
            <div className="admin-stats">
              <div className="admin-stat-card">
                <span>{courses.length}</span>
                <p>Tổng khóa học</p>
              </div>

              <div className="admin-stat-card">
                <span>{activeCourseCount}</span>
                <p>Đang mở bán</p>
              </div>

              <div className="admin-stat-card">
                <span>{ethTransactions.length}</span>
                <p>Giao dịch mua</p>
              </div>

              <div className="admin-stat-card">
                <span>{Number(totalRevenueEth).toFixed(4)} ETH</span>
                <p>Tổng doanh thu</p>
              </div>
            </div>

            <div className="admin-layout">
              <form className="admin-form" onSubmit={handleAddCourse}>
                <h3>Thêm khóa học mới</h3>

                <label>Tên khóa học</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Blockchain Cơ Bản"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                />

                <label>Mô tả ngắn</label>
                <textarea
                  placeholder="Nhập mô tả ngắn về khóa học"
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                />

                <label>Giá ETH</label>
                <input
                  type="text"
                  placeholder="Ví dụ: 0.01"
                  value={form.priceEth}
                  onChange={(e) =>
                    setForm({ ...form, priceEth: e.target.value })
                  }
                />

                <label>Ảnh khóa học</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setForm({ ...form, imageFile: e.target.files[0] })
                  }
                />

                <label>Tài liệu khóa học</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) =>
                    setForm({ ...form, contentFile: e.target.files[0] })
                  }
                />

                <button className="primary-btn" type="submit" disabled={addingCourse}>
                  {addingCourse ? "Đang upload IPFS..." : "Thêm khóa học"}
                </button>
              </form>

              <div className="admin-note">
                <h3>Luồng xử lý</h3>
                <div className="flow-item">1. Admin chọn ảnh và tài liệu</div>
                <div className="flow-item">2. Backend upload file lên Pinata/IPFS</div>
                <div className="flow-item">3. IPFS trả về CID</div>
                <div className="flow-item">4. CID và thông tin khóa học được lưu vào smart contract</div>
                <div className="flow-item">5. Người dùng mua khóa học bằng ETH</div>
              </div>
            </div>

            <div className="admin-course-manager">
              <div className="section-heading small-heading">
                <div>
                  <h2>Quản lý trạng thái khóa học</h2>
                  <p>Admin có thể ẩn hoặc hiện lại khóa học trên marketplace.</p>
                </div>

                <button className="ghost-btn" onClick={fetchCourses}>
                  Tải lại
                </button>
              </div>

              {courses.length === 0 && (
                <div className="empty-box">
                  <h3>Chưa có khóa học nào</h3>
                  <p>Hãy thêm khóa học trước khi quản lý trạng thái.</p>
                </div>
              )}

              {courses.length > 0 && (
                <div className="admin-course-list">
                  {courses.map((course) => {
                    const isUpdating = updatingCourseId === Number(course.id);

                    return (
                      <div className="admin-course-row" key={course.id.toString()}>
                        <div className="admin-course-info">
                          {course.imageCid && (
                            <img
                              src={getIpfsUrl(course.imageCid)}
                              alt={course.title}
                              className="admin-course-thumb"
                            />
                          )}

                          <div>
                            <h3>{course.title}</h3>
                            <p>{course.shortDescription}</p>
                            <span
                              className={course.active ? "status active" : "status inactive"}
                            >
                              {course.active ? "Đang mở bán" : "Đã ẩn"}
                            </span>
                          </div>
                        </div>

                        <div className="admin-course-action">
                          <strong>{ethers.formatEther(course.priceWei)} ETH</strong>

                          <button
                            className={course.active ? "danger-btn" : "success-btn"}
                            onClick={() => handleToggleCourseActive(course)}
                            disabled={isUpdating}
                          >
                            {isUpdating
                              ? "Đang xử lý..."
                              : course.active
                                ? "Ẩn khóa học"
                                : "Hiện lại"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function CourseGrid({
  courses,
  loadingCourses,
  isOwned,
  getIpfsUrl,
  handleBuyCourse,
  buyingCourseId,
}) {
  if (loadingCourses) {
    return (
      <div className="empty-box">
        <h3>Đang tải khóa học...</h3>
        <p>Đang đọc dữ liệu từ smart contract.</p>
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <div className="empty-box">
        <h3>Chưa có khóa học nào</h3>
        <p>Admin cần thêm khóa học mới để hiển thị tại đây.</p>
      </div>
    );
  }

  return (
    <div className="course-grid">
      {courses.map((course) => {
        const owned = isOwned(course.id);
        const inactive = !course.active;
        const isBuying = buyingCourseId === Number(course.id);

        return (
          <div className="course-card" key={course.id.toString()}>
            {course.imageCid ? (
              <img
                src={getIpfsUrl(course.imageCid)}
                alt={course.title}
                className="course-image"
              />
            ) : (
              <div className="course-image placeholder">No Image</div>
            )}

            <div className="course-body">
              <div className="course-top">
                <span className={inactive ? "status inactive" : "status active"}>
                  {inactive ? "Đã ẩn" : "Đang mở bán"}
                </span>
                <span className="course-id">ID #{course.id.toString()}</span>
              </div>

              <h3>{course.title}</h3>
              <p>{course.shortDescription}</p>

              <div className="course-footer">
                <strong>{ethers.formatEther(course.priceWei)} ETH</strong>

                {owned ? (
                  <button className="success-btn small" disabled>
                    Đã sở hữu
                  </button>
                ) : inactive ? (
                  <button className="disabled-btn small" disabled>
                    Đã ẩn
                  </button>
                ) : (
                  <button
                    className="primary-btn small"
                    onClick={() => handleBuyCourse(course)}
                    disabled={isBuying}
                  >
                    {isBuying ? "Đang mua..." : "Mua ngay"}
                  </button>
                )}
              </div>

              {owned && course.contentCid && (
                <a
                  className="document-link"
                  href={getIpfsUrl(course.contentCid)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Mở tài liệu khóa học →
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TransactionHistory({ history }) {
  return (
    <div className="history-box">
      <h3>Lịch sử giao dịch</h3>

      {history.length === 0 && (
        <p className="muted">Chưa có giao dịch mua khóa học nào.</p>
      )}

      {history.length > 0 && (
        <div className="history-list">
          {history.map((item, index) => (
            <div className="history-item" key={index}>
              <div>
                <strong>Course ID #{item.courseId.toString()}</strong>
                <p>
                  {new Date(Number(item.purchasedAt) * 1000).toLocaleString()}
                </p>
              </div>
              <span>{ethers.formatEther(item.priceWei)} ETH</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EthTransactionHistory({ transactions }) {
  function shortAddress(address) {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  return (
    <div className="history-box">
      <h3>Lịch sử ETH</h3>

      {transactions.length === 0 && (
        <p className="muted">
          Chưa có giao dịch ETH liên quan đến mua bán khóa học.
        </p>
      )}

      {transactions.length > 0 && (
        <div className="history-list">
          {transactions.map((item, index) => {
            const isReceive = item.type === "receive";

            return (
              <div className="history-item eth-history-item" key={index}>
                <div>
                  <strong>
                    {isReceive ? "Đã nhận ETH" : "Đã trả ETH"}
                  </strong>

                  <p>
                    Course ID #{item.courseId.toString()} ·{" "}
                    {new Date(Number(item.purchasedAt) * 1000).toLocaleString()}
                  </p>

                  <p>
                    From: {shortAddress(item.from)} → To:{" "}
                    {shortAddress(item.to)}
                  </p>

                  <a
                    className="tx-link"
                    href={`https://etherscan.io/tx/${item.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.preventDefault()}
                  >
                    Tx: {shortAddress(item.txHash)}
                  </a>
                </div>

                <span className={isReceive ? "eth-plus" : "eth-minus"}>
                  {isReceive ? "+" : "-"}
                  {ethers.formatEther(item.priceWei)} ETH
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default App;