const postsElement = document.querySelector('#posts');
const trendingElement = document.querySelector('#trending');
const eventsElement = document.querySelector('#events');
const connectionElement = document.querySelector('#connection');
const simulateButton = document.querySelector('#simulate');

let posts = [];
let latestState = null;
let simulationTimer = null;

function renderPosts() {
  postsElement.replaceChildren();
  for (const post of posts) {
    const article = document.createElement('article');
    article.className = 'post-card';
    const header = document.createElement('div');
    header.className = 'post-header';
    const avatar = document.createElement('div');
    avatar.className = `avatar ${post.color}`;
    avatar.textContent = post.initials;
    const byline = document.createElement('div');
    byline.className = 'byline';
    const author = document.createElement('strong');
    author.textContent = post.author;
    const date = document.createElement('span');
    date.textContent = `${post.time} · Public`;
    byline.append(author, date);
    const more = document.createElement('span');
    more.className = 'more';
    more.textContent = '•••';
    header.append(avatar, byline, more);

    const content = document.createElement('p');
    content.className = 'post-content';
    content.textContent = post.content;
    const stats = document.createElement('div');
    stats.className = 'post-stats';
    stats.innerHTML = `<span>♡ ${post.likes} likes</span><span>${post.comments} comments</span>`;
    const actions = document.createElement('div');
    actions.className = 'post-actions';
    const viewCount = document.createElement('span');
    viewCount.className = 'views';
    viewCount.dataset.postId = post.id;
    viewCount.textContent = `${latestState?.counts[post.id] ?? 0} views`;
    const button = document.createElement('button');
    button.className = 'view-button';
    button.type = 'button';
    button.textContent = 'View post →';
    button.addEventListener('click', () => sendView(post.id, button));
    actions.append(viewCount, button);
    article.append(header, content, stats, actions);
    postsElement.append(article);
  }
}

function renderState(state) {
  latestState = state;
  document.querySelectorAll('.views').forEach((element) => {
    element.textContent = `${state.counts[element.dataset.postId] ?? 0} views`;
  });

  trendingElement.replaceChildren();
  state.trending.forEach((item, index) => {
    const row = document.createElement('li');
    row.className = 'trending-row';
    const rank = document.createElement('span');
    rank.className = 'rank';
    rank.textContent = String(index + 1).padStart(2, '0');
    const details = document.createElement('span');
    details.className = 'trend-details';
    const title = document.createElement('strong');
    title.textContent = item.author;
    const summary = document.createElement('small');
    summary.textContent = item.content;
    details.append(title, summary);
    const count = document.createElement('span');
    count.className = 'trend-count';
    count.textContent = `${item.views} views`;
    row.append(rank, details, count);
    trendingElement.append(row);
  });

  eventsElement.replaceChildren();
  if (!state.recentEvents.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Views will appear here as they arrive.';
    eventsElement.append(empty);
  }
  for (const event of state.recentEvents) {
    const item = document.createElement('li');
    item.className = 'event-row';
    const label = document.createElement('span');
    label.textContent = `${posts.find((post) => post.id === event.postId)?.author ?? event.postId} viewed`;
    const time = document.createElement('time');
    time.dateTime = event.timestamp;
    time.textContent = new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    item.append(label, time);
    eventsElement.append(item);
  }
}

async function sendView(postId, button) {
  if (button) button.disabled = true;
  try {
    const response = await fetch(`/api/posts/${encodeURIComponent(postId)}/view`, { method: 'POST' });
    if (!response.ok) throw new Error((await response.json()).error || 'Could not record view');
    // The HTTP response does not contain a count. Wait for the consumer's Socket.IO update.
  } catch (error) {
    connectionElement.textContent = error.message;
    connectionElement.classList.add('error');
  } finally {
    if (button) button.disabled = false;
  }
}

simulateButton.addEventListener('click', () => {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
    simulateButton.querySelector('span').textContent = 'Simulate random activity';
    simulateButton.classList.remove('active');
    return;
  }
  if (!posts.length) return;
  simulateButton.querySelector('span').textContent = 'Stop simulation';
  simulateButton.classList.add('active');
  simulationTimer = setInterval(() => {
    const post = posts[Math.floor(Math.random() * posts.length)];
    sendView(post.id);
  }, 1000);
});

const socket = io();
socket.on('connect', () => {
  connectionElement.textContent = 'Connected live';
  connectionElement.classList.remove('error');
});
socket.on('disconnect', () => {
  connectionElement.textContent = 'Reconnecting…';
  connectionElement.classList.add('error');
});
socket.on('trends:update', renderState);

fetch('/api/posts')
  .then((response) => {
    if (!response.ok) throw new Error('Could not load posts');
    return response.json();
  })
  .then((data) => {
    posts = data;
    renderPosts();
    if (latestState) renderState(latestState);
  })
  .catch((error) => { postsElement.textContent = error.message; });
