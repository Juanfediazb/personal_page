const textArea = document.querySelector("#post-text");
const count = document.querySelector("#post-count");
const postButton = document.querySelector("#post-button");
const status = document.querySelector("#post-status");

const LIMIT = 2000;

function setStatus(message, kind = "") {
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
  const length = textArea.value.length;
  count.textContent = `${length} / ${LIMIT}`;
  postButton.disabled = length === 0 || length > LIMIT;
}

textArea.addEventListener("input", updateCount);

postButton.addEventListener("click", async () => {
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
    setStatus(cause.message, "error");
    postButton.disabled = false;
  }
});

updateCount();
textArea.focus();
