// Posts loader for main page

function getPosts() {
    const stored = localStorage.getItem('blog_posts');
    if (stored) {
        return JSON.parse(stored);
    }
    // Default posts if none in localStorage
    return [
        {
            id: 1,
            title: 'Getting Started with Blogging',
            content: `<p>Welcome to my first blog post!</p>`,
            date: 'February 6, 2026',
            points: 12,
            comments: 3
        },
        {
            id: 2,
            title: 'The Art of Writing',
            content: `<p>Writing is a craft that takes time to develop.</p>`,
            date: 'February 5, 2026',
            points: 8,
            comments: 1
        },
        {
            id: 3,
            title: 'Finding Inspiration',
            content: `<p>Where do ideas come from?</p>`,
            date: 'February 4, 2026',
            points: 5,
            comments: 0
        }
    ];
}

function renderPosts() {
    const posts = getPosts();
    const container = document.getElementById('posts-container');

    if (!container) return;

    if (posts.length === 0) {
        container.innerHTML = '<p style="padding: 20px; color: #828282;">No posts yet.</p>';
        return;
    }

    container.innerHTML = posts.map((post, index) => `
        <div class="post-item">
            <span class="post-rank">${index + 1}.</span>
            <div class="post-content">
                <div class="post-title">
                    <a href="post.html?id=${post.id}">${post.title}</a>
                </div>
                <div class="post-meta">
                    ${post.points} points | <a href="post.html?id=${post.id}">${post.comments} comments</a> | ${post.date}
                </div>
            </div>
        </div>
    `).join('');
}

// Run on page load
document.addEventListener('DOMContentLoaded', renderPosts);
