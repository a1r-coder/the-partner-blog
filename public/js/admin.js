// Admin Panel JavaScript

// Initialize posts from localStorage or use defaults
function getPosts() {
    const stored = localStorage.getItem('blog_posts');
    if (stored) {
        return JSON.parse(stored);
    }
    // Default posts
    return [
        {
            id: 1,
            title: 'Getting Started with Blogging',
            content: `<p>Welcome to my first blog post! I'm thrilled to finally have this space to share my thoughts and experiences with you.</p>
<p>Starting a blog has been on my mind for a while now. There's something powerful about putting your thoughts into words and sharing them with the world.</p>
<h2>Why I Started This Blog</h2>
<p>I've always believed that everyone has a unique perspective worth sharing.</p>
<ul>
<li>Document my journey and growth</li>
<li>Share knowledge and insights</li>
<li>Connect with like-minded individuals</li>
</ul>`,
            date: 'February 6, 2026',
            points: 12,
            comments: 3
        },
        {
            id: 2,
            title: 'The Art of Writing',
            content: `<p>Writing is a craft that takes time to develop. Like any skill, it improves with practice, patience, and a willingness to learn from mistakes.</p>
<h2>Write Every Day</h2>
<p>The most important habit for any aspiring writer is consistency.</p>
<h2>Read Widely</h2>
<p>Good writers are almost always voracious readers.</p>`,
            date: 'February 5, 2026',
            points: 8,
            comments: 1
        },
        {
            id: 3,
            title: 'Finding Inspiration',
            content: `<p>Where do ideas come from? This question has fascinated creators, artists, and thinkers throughout history.</p>
<h2>Inspiration Is Everywhere</h2>
<p>The truth is, inspiration surrounds us. It's in the conversations we have, the places we visit, the books we read.</p>`,
            date: 'February 4, 2026',
            points: 5,
            comments: 0
        }
    ];
}

function savePosts(posts) {
    localStorage.setItem('blog_posts', JSON.stringify(posts));
}

function formatDate(date) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function generateId() {
    return Date.now();
}

function showMessage(text, type) {
    const existing = document.querySelector('.message');
    if (existing) existing.remove();

    const message = document.createElement('div');
    message.className = `message message-${type}`;
    message.textContent = text;

    const form = document.getElementById('post-form');
    form.parentNode.insertBefore(message, form);

    setTimeout(() => message.remove(), 3000);
}

function renderPostsList() {
    const posts = getPosts();
    const container = document.getElementById('posts-list');

    if (posts.length === 0) {
        container.innerHTML = '<p class="no-posts">No posts yet. Create your first post above!</p>';
        return;
    }

    container.innerHTML = posts.map(post => `
        <div class="admin-post-item" data-id="${post.id}">
            <div class="admin-post-info">
                <div class="admin-post-title">${post.title}</div>
                <div class="admin-post-date">${post.date}</div>
            </div>
            <div class="admin-post-actions">
                <button class="btn btn-secondary btn-small" onclick="editPost(${post.id})">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deletePost(${post.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Create new post
document.getElementById('post-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();

    if (!title || !content) {
        showMessage('Please fill in all fields', 'error');
        return;
    }

    const posts = getPosts();
    const newPost = {
        id: generateId(),
        title: title,
        content: content.replace(/\n/g, '<br>'),
        date: formatDate(new Date()),
        points: 0,
        comments: 0
    };

    posts.unshift(newPost);
    savePosts(posts);

    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';

    showMessage('Post published successfully!', 'success');
    renderPostsList();
});

// Clear form
document.getElementById('clear-form').addEventListener('click', function() {
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
});

// Delete post
function deletePost(id) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    let posts = getPosts();
    posts = posts.filter(p => p.id !== id);
    savePosts(posts);

    showMessage('Post deleted', 'success');
    renderPostsList();
}

// Edit post
function editPost(id) {
    const posts = getPosts();
    const post = posts.find(p => p.id === id);
    if (!post) return;

    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Edit Post</h3>
                <button class="modal-close">&times;</button>
            </div>
            <form id="edit-form">
                <div class="form-group">
                    <label for="edit-title">Title</label>
                    <input type="text" id="edit-title" value="${post.title}" required>
                </div>
                <div class="form-group">
                    <label for="edit-content">Content</label>
                    <textarea id="edit-content" required>${post.content.replace(/<br>/g, '\n')}</textarea>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Save Changes</button>
                    <button type="button" class="btn btn-secondary" id="cancel-edit">Cancel</button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    // Close modal
    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
    modal.querySelector('#cancel-edit').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });

    // Save changes
    modal.querySelector('#edit-form').addEventListener('submit', function(e) {
        e.preventDefault();

        const newTitle = document.getElementById('edit-title').value.trim();
        const newContent = document.getElementById('edit-content').value.trim();

        if (!newTitle || !newContent) return;

        const posts = getPosts();
        const index = posts.findIndex(p => p.id === id);
        if (index !== -1) {
            posts[index].title = newTitle;
            posts[index].content = newContent.replace(/\n/g, '<br>');
            savePosts(posts);
        }

        modal.remove();
        showMessage('Post updated successfully!', 'success');
        renderPostsList();
    });
}

// Initialize
renderPostsList();
