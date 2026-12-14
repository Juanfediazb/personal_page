const textArea = document.querySelector("#post-text");
const count = document.querySelector("#post-count");
const postButton = document.querySelector("#post-button");
const status = document.querySelector("#post-status");
const authorNode = document.querySelector("#post-author");

const LIMIT = 2000;

let currentUser = null;

function setStatus(message, kind = "") {
  if (!status) return;
  status.textContent = message;
  status.className = `blog-status${kind ? ` blog-status--${kind}` : ""}`;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function updateCount() {
  if (!textArea || !count || !postButton) return;
  const length = textArea.value.length;
  count.textContent = `${length} / ${LIMIT}`;
  postButton.disabled = length === 0 || length > LIMIT;
}

function showSignIn() {
  const main = document.querySelector("#writer-main");
  if (!main) return;
  main.replaceChildren();
  const section = document.createElement("section");
  section.className = "composer";
  const message = document.createElement("p");
  message.className = "blog-muted";
  message.textContent = "Sign in with your account to write a post.";
  const link = document.createElement("a");
  link.className = "btn btn--primary";
  link.href = `/login?next=${encodeURIComponent(location.pathname)}`;
  link.textContent = "Sign in";
  section.append(message, link);
  main.append(section);
}

function bindComposer() {
  if (!textArea) return;
  if (authorNode && currentUser) {
    authorNode.textContent = currentUser.name || currentUser.email;
  }
  textArea.addEventListener("input", updateCount);
  textArea.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      postButton?.click();
    }
  });

  postButton?.addEventListener("click", async () => {
    const text = textArea.value.trim();
    if (!text) return;
    postButton.disabled = true;
    setStatus("Posting…");
    try {
      const result = await api("/api/blog/posts", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      textArea.value = "";
      updateCount();
      setStatus("Posted.", "success");
      if (result?.post?.slug) {
        const link = document.createElement("a");
        link.href = `/blog/${encodeURIComponent(result.post.slug)}`;
        link.textContent = "View post";
        status.append(" ");
        status.append(link);
      }
    } catch (cause) {
      if (/sign in/i.test(cause.message)) {
        window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
        return;
      }
      setStatus(cause.message, "error");
      postButton.disabled = false;
    }
  });

  updateCount();
  textArea.focus();
}

async function init() {
  try {
    const response = await fetch("/api/account/session", { credentials: "same-origin" });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.authenticated && data.user) {
      currentUser = data.user;
      bindComposer();
      return;
    }
  } catch {
    // fall through to sign in
  }
  showSignIn();
}

init();
