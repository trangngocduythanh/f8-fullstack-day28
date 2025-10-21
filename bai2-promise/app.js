// =====================================
// KHAI BÁO BIẾN & HÀM DÙNG CHUNG
// =====================================

// --- Phần liên quan tới User và Posts ---
const userIdInput = document.querySelector("#user-id-input");
const searchUserBtn = document.querySelector("#search-user-btn");
const userProfileCard = document.querySelector("#user-profile-card");
const postsContainer = document.querySelector("#posts-container");

// --- Loading & Error cho Posts ---
const postsLoading = document.querySelector("#posts-loading");
const postsError = document.querySelector("#posts-error");
const postsErrorText = document.querySelector("#posts-error-text");

// Hiện / ẩn trạng thái loading khi load Posts
function showPostsLoading(isShow) {
    postsLoading.classList.toggle("show", isShow);
}

// Hiện thông báo lỗi nếu API lỗi
function showPostsError(message = "") {
    if (message) {
        postsErrorText.textContent = message;
        postsError.classList.add("show");
    } else postsError.classList.remove("show");
}

// --- Các phần tử hiển thị thông tin user ---
const userName = document.querySelector("#user-name");
const userEmail = document.querySelector("#user-email");
const userPhone = document.querySelector("#user-phone");
const userWebsite = document.querySelector("#user-website");
const userCompany = document.querySelector("#user-company");
const userAddress = document.querySelector("#user-address");
const userLoading = document.querySelector("#user-loading");
const userError = document.querySelector("#user-error");
const userErrorText = document.querySelector("#user-error-text");

// Hiện / ẩn loading user
function showUserLoading(isShow) {
    userLoading.classList.toggle("show", isShow);
}

// Hiện thông báo lỗi user
function showUserError(message = "") {
    if (message) {
        userErrorText.textContent = message;
        userError.classList.add("show");
    } else userError.classList.remove("show");
}

// =======================================================
// 2.1: Promise wrapper cho XHR + Retry Mechanism
// =======================================================

function sendRequest(method, url, retryCount = 0) {
    // Hàm trả về Promise — dùng XHR
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url);

        xhr.onload = function () {
            // Kiểm tra status hợp lệ
            if (this.status >= 200 && this.status < 400) {
                const data = JSON.parse(this.responseText);
                resolve(data); // Thành công → resolve data
            } else {
                reject(`HTTP error: ${this.status}`); // Sai mã HTTP
            }
        };

        xhr.onerror = function () {
            reject("Network error!"); // Lỗi mạng
        };

        xhr.send();
    }).catch((error) => {
        // Nếu lỗi, retry lại 1 lần sau 2s
        if (retryCount < 1) {
            const retryMessage = `⚠️ Lỗi "${error}". Thử lại sau 2 giây (lần ${
                retryCount + 1
            })...`;
            console.warn(retryMessage);

            // Hiển thị retry message ra giao diện
            const retryEl = document.querySelector("#retry-message");
            if (retryEl) {
                retryEl.textContent = retryMessage;
                retryEl.classList.add("show");
            }

            // Delay 2s rồi gọi lại chính hàm này
            return new Promise((resolve) => setTimeout(resolve, 2000)).then(
                () => {
                    if (retryEl) retryEl.textContent = "";
                    return sendRequest(method, url, retryCount + 1);
                }
            );
        } else {
            // Nếu retry rồi mà vẫn lỗi → quăng lỗi ra ngoài
            throw error;
        }
    });
}

// =======================================================
// USER PROFILE CARD (Promise-based + Retry)
// =======================================================

// Hàm render thông tin user ra giao diện
function renderProfile(user) {
    userName.textContent = user?.name ?? "—";
    userEmail.textContent = user?.email ?? "—";
    userPhone.textContent = user?.phone ?? "—";
    userWebsite.textContent = user?.website ?? "—";
    userCompany.textContent = user?.company?.name ?? "—";
    userAddress.textContent = user?.address
        ? `${user.address.street}, ${user.address.city}`
        : "—";
}

// Xử lý khi bấm nút "Tìm User"
searchUserBtn.addEventListener("click", () => {
    const userId = Number(userIdInput.value);

    // Check input hợp lệ (1–10)
    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        userProfileCard.classList.remove("show");
        return;
    }

    showUserError("");
    showUserLoading(true);

    // Gọi API user → nếu lỗi thì tự retry
    sendRequest("GET", `https://jsonplaceholder.typicode.com/users/${userId}`)
        .then((user) => {
            renderProfile(user);
            userProfileCard.classList.add("show");
            showUserError("");
        })
        .catch((error) => {
            showUserError(`Không thể tải thông tin user! (${error})`);
            userProfileCard.classList.remove("show");
        })
        .finally(() => showUserLoading(false));
});

// =======================================================
// POSTS + COMMENTS (Promise chain + Retry + Xem thêm)
// =======================================================

let postLimit = 5; // Số post hiển thị ban đầu

function getPosts(limit = 5) {
    showPostsError("");
    showPostsLoading(true);

    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/posts?_limit=${limit}`
    )
        .then((posts) => {
            // Render danh sách bài viết
            postsContainer.innerHTML = posts
                .map(
                    (post) => `
                    <div class="post-item">
                        <h4 class="post-title">${post.title}</h4>
                        <p class="post-body">${post.body}</p>
                        <button data-id="${post.id}" class="show-comments-btn">
                            Xem comments
                        </button>
                        <div class="comments-post-id-${post.id} comments-container"></div>
                    </div>
                `
                )
                .join("");
        })
        .catch((error) => {
            showPostsError(`Không thể tải danh sách bài viết! (${error})`);
        })
        .finally(() => showPostsLoading(false));
}

// Gọi API lần đầu (mặc định 5 bài)
getPosts();

// Xử lý nút "Xem thêm" → mỗi lần +5 bài
const loadMoreBtn = document.querySelector("#load-more-posts-btn");
loadMoreBtn.style.display = "block";
loadMoreBtn.addEventListener("click", () => {
    postLimit += 5;
    getPosts(postLimit);
});

// Khi bấm "Xem comments" trong từng bài viết
postsContainer.addEventListener("click", (e) => {
    const button = e.target.closest(".show-comments-btn");
    if (!button) return;

    const postId = button.dataset.id;
    const commentsContainer = document.querySelector(
        `.comments-post-id-${postId}`
    );

    // Gọi 3 API nối tiếp bằng Promise chain (tránh callback hell)
    sendRequest("GET", `https://jsonplaceholder.typicode.com/posts/${postId}`)
        .then((post) =>
            sendRequest(
                "GET",
                `https://jsonplaceholder.typicode.com/users/${post.userId}`
            ).then((user) => ({ post, user }))
        )
        .then(({ post, user }) =>
            sendRequest(
                "GET",
                `https://jsonplaceholder.typicode.com/posts/${post.id}/comments`
            ).then((comments) => ({ user, comments }))
        )
        .then(({ user, comments }) => {
            // Hiển thị tác giả + danh sách comment
            commentsContainer.innerHTML = `
                <div class="post-author">
                    <h4>Tác giả bài viết:</h4>
                    <p><strong>${user.name}</strong></p>
                </div>
                ${comments
                    .map(
                        (c) => `
                        <div class="comment-item">
                            <div class="comment-author">${c.name}</div>
                            <div class="comment-email">${c.email}</div>
                            <div class="comment-body">${c.body}</div>
                        </div>`
                    )
                    .join("")}
            `;
            commentsContainer.classList.toggle("show");
        })
        .catch((error) => alert(`Lỗi tải dữ liệu: ${error}`));
});

// =======================================================
// TODO LIST VỚI FILTER (Promise + Retry)
// =======================================================

const todoUserIdInput = document.querySelector("#todo-user-id-input");
const loadTodosBtn = document.querySelector("#load-todos-btn");
const todoList = document.querySelector("#todo-list");
const todoFilters = document.querySelectorAll(".filter-btn");

const totalTodosEl = document.querySelector("#total-todos");
const completedTodosEl = document.querySelector("#completed-todos");
const incompleteTodosEl = document.querySelector("#incomplete-todos");
const todosLoading = document.querySelector("#todos-loading");
const todosError = document.querySelector("#todos-error");
const todosErrorText = document.querySelector("#todos-error-text");

// Loading và lỗi Todo
function showLoading(isShow) {
    todosLoading.classList.toggle("show", isShow);
}
function showError(message = "") {
    if (message) {
        todosErrorText.textContent = message;
        todosError.classList.add("show");
    } else todosError.classList.remove("show");
}

// Dữ liệu Todo hiện tại
let todosData = [];
let currentFilter = "all";

// Hàm render Todo ra giao diện
function renderTodos(filter = "all") {
    let filtered = todosData;
    if (filter === "completed") filtered = todosData.filter((t) => t.completed);
    else if (filter === "incomplete")
        filtered = todosData.filter((t) => !t.completed);

    todoList.innerHTML = filtered
        .map(
            (todo) => `
            <div class="todo-item ${
                todo.completed ? "completed" : "incomplete"
            }">
                <div class="todo-checkbox">${todo.completed ? "✓" : "X"}</div>
                <div class="todo-text">${todo.title}</div>
            </div>`
        )
        .join("");

    // Cập nhật thống kê
    totalTodosEl.textContent = todosData.length;
    completedTodosEl.textContent = todosData.filter((t) => t.completed).length;
    incompleteTodosEl.textContent = todosData.filter(
        (t) => !t.completed
    ).length;
}

// Khi bấm “Load Todos”
loadTodosBtn.addEventListener("click", () => {
    const userId = Number(todoUserIdInput.value);

    // Validate input
    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        return;
    }

    showError("");
    showLoading(true);

    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/users/${userId}/todos`
    )
        .then((todos) => {
            todosData = todos;
            currentFilter = "all";

            // Gắn lại trạng thái “All” là active
            todoFilters.forEach((btn) =>
                btn.classList.toggle("active", btn.dataset.filter === "all")
            );

            renderTodos();
        })
        .catch((error) => showError(`Không thể tải todos! (${error})`))
        .finally(() => showLoading(false));
});

// Khi bấm các nút filter (All / Completed / Incomplete)
todoFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
        todoFilters.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderTodos(currentFilter);
    });
});
