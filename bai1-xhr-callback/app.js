// =====================================
// KHAI BÁO BIẾN VÀ HÀM DÙNG CHUNG
// =====================================

// --- DOM element cho phần User, Posts ---
const userIdInput = document.querySelector("#user-id-input");
const searchUserBtn = document.querySelector("#search-user-btn");
const userProfileCard = document.querySelector("#user-profile-card");
const userError = document.querySelector("#user-error");
const postsContainer = document.querySelector("#posts-container");

// --- Loading & Error cho phần Posts ---
const postsLoading = document.querySelector("#posts-loading");
const postsError = document.querySelector("#posts-error");
const postsErrorText = document.querySelector("#posts-error-text");

// Hiện / ẩn loading posts
function showPostsLoading(isShow) {
    if (isShow) postsLoading.classList.add("show");
    else postsLoading.classList.remove("show");
}

// Hiện / ẩn thông báo lỗi posts
function showPostsError(message = "") {
    if (message) {
        postsErrorText.textContent = message;
        postsError.classList.add("show");
    } else {
        postsError.classList.remove("show");
    }
}

// --- DOM element hiển thị thông tin User ---
const userName = document.querySelector("#user-name");
const userEmail = document.querySelector("#user-email");
const userPhone = document.querySelector("#user-phone");
const userWebsite = document.querySelector("#user-website");
const userCompany = document.querySelector("#user-company");
const userAddress = document.querySelector("#user-address");

// --- Loading & Error cho phần User ---
const userLoading = document.querySelector("#user-loading");
const userErrorText = document.querySelector("#user-error-text");

// Hiện / ẩn loading user
function showUserLoading(isShow) {
    if (isShow) userLoading.classList.add("show");
    else userLoading.classList.remove("show");
}

// Hiện / ẩn lỗi user
function showUserError(message = "") {
    const userError = document.querySelector("#user-error");
    if (message) {
        userErrorText.textContent = message;
        userError.classList.add("show");
    } else {
        userError.classList.remove("show");
    }
}

// =======================================================
// 1.1: Utility XHR (Callback pattern: callback(error, data))
// =======================================================
function sendRequest(method, url, callback) {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);

    // Khi request trả về → kiểm tra mã status
    xhr.onload = function () {
        if (this.status >= 200 && this.status < 400) {
            const data = JSON.parse(this.responseText);
            callback(null, data); // ✅ Thành công
        } else {
            callback(`HTTP error: ${this.status}`, null); // ❌ Lỗi HTTP
        }
    };

    xhr.send();
}

// =======================================================
// 1.2: USER PROFILE CARD
// =======================================================

// Render thông tin user ra giao diện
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

// Khi click nút “Tìm User”
searchUserBtn.addEventListener("click", () => {
    const userId = Number(userIdInput.value);

    // Validate input (User ID phải từ 1–10)
    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        userProfileCard.classList.remove("show");
        return;
    }

    // Hiện loading, ẩn lỗi cũ
    showUserError("");
    showUserLoading(true);

    // Gọi API lấy thông tin user
    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/users/${userId}`,
        (error, user) => {
            showUserLoading(false); // Tắt loading dù thành công hay lỗi

            if (error) {
                showUserError(`Không thể tải thông tin user! (${error})`);
                userProfileCard.classList.remove("show");
                return;
            }

            // Hiển thị thông tin user ra card
            userProfileCard.classList.add("show");
            showUserError("");
            renderProfile(user);
        }
    );
});

// =======================================================
// 1.2: POSTS + COMMENTS (Callback Hell Challenge)
// =======================================================

function getPosts() {
    showPostsError("");
    showPostsLoading(true);

    // Gọi API lấy 5 bài post đầu tiên
    sendRequest(
        "GET",
        "https://jsonplaceholder.typicode.com/posts?_limit=5",
        (error, posts) => {
            showPostsLoading(false);

            if (error) {
                showPostsError(`Không thể tải danh sách bài viết! (${error})`);
                return;
            }

            // Render danh sách post ra màn hình
            postsContainer.innerHTML = posts
                .map(
                    (post) => `
                    <div class="post-item">
                        <h4 class="post-title">${post.title}</h4>
                        <p class="post-body">${post.body}</p>
                        <button data-id="${post.id}" class="show-comments-btn">Xem comments</button>
                        <div class="comments-post-id-${post.id} comments-container"></div>
                    </div>
                `
                )
                .join("");
        }
    );
}

// Tự động load 5 posts khi vào trang
getPosts();

// Khi click nút “Xem comments”
postsContainer.addEventListener("click", (e) => {
    const button = e.target.closest(".show-comments-btn");
    if (!button) return;

    const postId = button.dataset.id;

    // 1️⃣ Gọi API lấy chi tiết post (để biết userId)
    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/posts/${postId}`,
        (error, post) => {
            if (error) return alert("Lỗi lấy bài viết!");

            // 2️⃣ Gọi API lấy thông tin user (tác giả)
            sendRequest(
                "GET",
                `https://jsonplaceholder.typicode.com/users/${post.userId}`,
                (error, user) => {
                    if (error) return alert("Lỗi lấy thông tin user!");

                    // 3️⃣ Gọi API lấy comments của bài viết
                    sendRequest(
                        "GET",
                        `https://jsonplaceholder.typicode.com/posts/${postId}/comments`,
                        (error, comments) => {
                            if (error) return alert("Lỗi lấy comments!");

                            // Render author + comments ra giao diện
                            const commentsContainer = document.querySelector(
                                `.comments-post-id-${postId}`
                            );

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
                        }
                    );
                }
            );
        }
    );
});

// =======================================================
// 1.3: TODO LIST VỚI FILTER + LOADING / ERROR
// =======================================================

// --- DOM elements cho phần Todo ---
const todoUserIdInput = document.querySelector("#todo-user-id-input");
const loadTodosBtn = document.querySelector("#load-todos-btn");
const todoList = document.querySelector("#todo-list");
const todoFilters = document.querySelectorAll(".filter-btn");

const totalTodosEl = document.querySelector("#total-todos");
const completedTodosEl = document.querySelector("#completed-todos");
const incompleteTodosEl = document.querySelector("#incomplete-todos");

// --- Loading & Error Todo ---
const todosLoading = document.querySelector("#todos-loading");
const todosError = document.querySelector("#todos-error");
const todosErrorText = document.querySelector("#todos-error-text");

// Hiện / ẩn loading Todo
function showLoading(isShow) {
    if (isShow) todosLoading.classList.add("show");
    else todosLoading.classList.remove("show");
}

// Hiện / ẩn lỗi Todo
function showError(message = "") {
    if (message) {
        todosErrorText.textContent = message;
        todosError.classList.add("show");
    } else {
        todosError.classList.remove("show");
    }
}

// --- Biến lưu dữ liệu todos hiện tại ---
let todosData = [];
let currentFilter = "all";

// Hàm render todos theo filter hiện tại
function renderTodos(filter = "all") {
    let filtered = todosData;

    if (filter === "completed") {
        filtered = todosData.filter((t) => t.completed);
    } else if (filter === "incomplete") {
        filtered = todosData.filter((t) => !t.completed);
    }

    // Render todos ra giao diện
    todoList.innerHTML = filtered
        .map(
            (todo) => `
        <div class="todo-item ${todo.completed ? "completed" : "incomplete"}" 
             data-todo-id="${todo.id}">
            <div class="todo-checkbox">${todo.completed ? "✓" : "X"}</div>
            <div class="todo-text">${todo.title}</div>
        </div>
    `
        )
        .join("");

    // Cập nhật số liệu thống kê
    totalTodosEl.textContent = todosData.length;
    completedTodosEl.textContent = todosData.filter((t) => t.completed).length;
    incompleteTodosEl.textContent = todosData.filter(
        (t) => !t.completed
    ).length;
}

// Khi click “Load Todos”
loadTodosBtn.addEventListener("click", () => {
    const userId = Number(todoUserIdInput.value);

    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        return;
    }

    // Hiện loading + ẩn lỗi cũ
    showError("");
    showLoading(true);

    // Gọi API lấy todos
    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/users/${userId}/todos`,
        (error, todos) => {
            showLoading(false);

            if (error) {
                showError(`Không thể tải todos! (${error})`);
                return;
            }

            // Lưu dữ liệu & render
            todosData = todos;
            currentFilter = "all";

            // Set lại filter button “Tất cả” là active
            todoFilters.forEach((btn) =>
                btn.classList.toggle("active", btn.dataset.filter === "all")
            );

            renderTodos();
        }
    );
});

// Khi click các nút filter (All / Completed / Incomplete)
todoFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
        // Gỡ active cũ, set active mới
        todoFilters.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        currentFilter = btn.dataset.filter;
        renderTodos(currentFilter);
    });
});
