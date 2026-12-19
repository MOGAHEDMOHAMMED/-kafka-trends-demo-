// The same five posts are sent to the browser and used to validate incoming views.
const posts = [
  {
    id: 'post-1',
    author: 'Maya Chen',
    initials: 'MC',
    time: '2 hours ago',
    color: 'rose',
    content: 'The neighborhood garden is blooming again! 🌱 Who wants to help plant tomatoes this weekend?',
    likes: 24,
    comments: 6
  },
  {
    id: 'post-2',
    author: 'Noah Williams',
    initials: 'NW',
    time: '4 hours ago',
    color: 'blue',
    content: 'Just finished my first 10K run. The sunrise made every early-morning practice worth it. 🏃',
    likes: 38,
    comments: 11
  },
  {
    id: 'post-3',
    author: 'Aisha Patel',
    initials: 'AP',
    time: 'Yesterday',
    color: 'violet',
    content: 'A tiny reminder: take a break, drink some water, and share something good that happened today. ☀️',
    likes: 67,
    comments: 19
  },
  {
    id: 'post-4',
    author: 'Leo Garcia',
    initials: 'LG',
    time: 'Yesterday',
    color: 'amber',
    content: 'Our community book swap is back on Saturday. Bring a favorite and discover a new one! 📚',
    likes: 31,
    comments: 8
  },
  {
    id: 'post-5',
    author: 'Zoe Martin',
    initials: 'ZM',
    time: '2 days ago',
    color: 'green',
    content: 'Made a little weekend playlist for rainy afternoons. What song should I add next? 🎶',
    likes: 45,
    comments: 14
  }
];

module.exports = posts;
