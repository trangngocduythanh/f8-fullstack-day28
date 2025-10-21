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
// 3.3: Async function wrapper (try/catch + retry)
// =======================================================

async function sendRequest(method, url, retryCount = 0) {
    try {
        // Gọi API bằng fetch
        const response = await fetch(url, { method });

        // Nếu status không thành công thì ném lỗi
        if (!response.ok) {
            throw `HTTP error: ${response.status}`;
        }

        // Parse JSON và trả về dữ liệu
        const data = await response.json();
        return data;
    } catch (error) {
        console.warn(`Lỗi: ${error}`);

        // Nếu chưa retry lần nào → thử lại sau 2 giây
        if (retryCount < 1) {
            console.log(`Thử gọi lại sau 2 giây (lần ${retryCount + 1})...`);

            // Đợi 2 giây rồi retry
            await new Promise((resolve) => setTimeout(resolve, 2000));
            return sendRequest(method, url, retryCount + 1);
        } else {
            // Nếu retry rồi vẫn lỗi → báo lỗi ra ngoài
            throw error;
        }
    }
}

// =======================================================
// USER PROFILE CARD (Refactor async/await)
// =======================================================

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

// Dùng async/await thay cho .then()
searchUserBtn.addEventListener("click", async () => {
    const userId = Number(userIdInput.value);

    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        userProfileCard.classList.remove("show");
        return;
    }

    showUserError("");
    showUserLoading(true);

    try {
        const user = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/users/${userId}`
        );
        renderProfile(user);
        userProfileCard.classList.add("show");
        showUserError("");
    } catch (error) {
        showUserError(`Không thể tải thông tin user! (${error})`);
        userProfileCard.classList.remove("show");
    } finally {
        showUserLoading(false);
    }
});

// =======================================================
// POSTS + COMMENTS (Refactor async/await)
// =======================================================

let postLimit = 5;

async function getPosts(limit = 5) {
    showPostsError("");
    showPostsLoading(true);

    try {
        const posts = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/posts?_limit=${limit}`
        );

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
    } catch (error) {
        showPostsError(`Không thể tải danh sách bài viết! (${error})`);
    } finally {
        showPostsLoading(false);
    }
}

getPosts();

// Xử lý "Xem thêm"
const loadMoreBtn = document.querySelector("#load-more-posts-btn");
loadMoreBtn.style.display = "block";
loadMoreBtn.addEventListener("click", () => {
    postLimit += 5;
    getPosts(postLimit);
});

// Khi bấm "Xem comments"
postsContainer.addEventListener("click", async (e) => {
    const button = e.target.closest(".show-comments-btn");
    if (!button) return;

    const postId = button.dataset.id;
    const commentsContainer = document.querySelector(
        `.comments-post-id-${postId}`
    );

    try {
        // Sequential API calls bằng async/await
        const post = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/posts/${postId}`
        );
        const user = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/users/${post.userId}`
        );
        const comments = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/posts/${post.id}/comments`
        );

        // Render tác giả + comments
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
    } catch (error) {
        alert(`Lỗi tải dữ liệu: ${error}`);
    }
});

// =======================================================
// TODO LIST VỚI FILTER (Refactor async/await)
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

function showLoading(isShow) {
    todosLoading.classList.toggle("show", isShow);
}
function showError(message = "") {
    if (message) {
        todosErrorText.textContent = message;
        todosError.classList.add("show");
    } else todosError.classList.remove("show");
}

let todosData = [];
let currentFilter = "all";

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

    totalTodosEl.textContent = todosData.length;
    completedTodosEl.textContent = todosData.filter((t) => t.completed).length;
    incompleteTodosEl.textContent = todosData.filter(
        (t) => !t.completed
    ).length;
}

// Refactor async/await
loadTodosBtn.addEventListener("click", async () => {
    const userId = Number(todoUserIdInput.value);

    if (!Number.isInteger(userId) || userId < 1 || userId > 10) {
        alert("Vui lòng nhập User ID từ 1 đến 10!");
        return;
    }

    showError("");
    showLoading(true);

    try {
        const todos = await sendRequest(
            "GET",
            `https://jsonplaceholder.typicode.com/users/${userId}/todos`
        );

        todosData = todos;
        currentFilter = "all";

        todoFilters.forEach((btn) =>
            btn.classList.toggle("active", btn.dataset.filter === "all")
        );

        renderTodos();
    } catch (error) {
        showError(`Không thể tải todos! (${error})`);
    } finally {
        showLoading(false);
    }
});

// Khi click các nút filter (All / Completed / Incomplete)
todoFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
        todoFilters.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderTodos(currentFilter);
    });
});
