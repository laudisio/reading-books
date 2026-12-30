const { apiBaseUrl, endpoints } = window.APP_CONFIG;

const booksTableBody = document.getElementById('booksTableBody');
const filtersForm = document.getElementById('filtersForm');
const clearFiltersBtn = document.getElementById('clearFilters');
const reloadBooksBtn = document.getElementById('reloadBooks');
const userFeedback = document.getElementById('userFeedback');
const resultsInfo = document.getElementById('resultsInfo');
const emptyState = document.getElementById('emptyState');
const statTotalBooks = document.getElementById('statTotalBooks');
const statTotalAuthors = document.getElementById('statTotalAuthors');
const statTotalYears = document.getElementById('statTotalYears');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function updateStats(books) {
  const list = Array.isArray(books) ? books : [];
  if (statTotalBooks) statTotalBooks.textContent = String(list.length);
  if (statTotalAuthors) {
    const authors = new Set(
      list.map((b) => (b.author ?? '').trim().toLowerCase()).filter(Boolean)
    );
    statTotalAuthors.textContent = String(authors.size);
  }
  if (statTotalYears) {
    const years = new Set(
      list.map((b) => b.readYear).filter((y) => y !== null && y !== undefined && y !== '')
    );
    statTotalYears.textContent = String(years.size);
  }
}

function showFeedback(message, type = 'success') {
  userFeedback.textContent = message;
  userFeedback.className = `feedback ${type}`;
  userFeedback.classList.remove('hidden');
}

function hideFeedback() {
  userFeedback.className = 'feedback hidden';
}

function buildQueryString(filters) {
  const params = new URLSearchParams();

  if (filters.title) params.append('title', filters.title.trim());
  if (filters.author) params.append('author', filters.author.trim());
  if (filters.readYear) params.append('readYear', filters.readYear);

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

function renderTable(books) {
  booksTableBody.innerHTML = '';
  updateStats(books);

  if (!Array.isArray(books) || books.length === 0) {
    emptyState.classList.remove('hidden');
    resultsInfo.textContent = '0 book(s) found.';
    return;
  }

  emptyState.classList.add('hidden');
  resultsInfo.textContent = `${books.length} book(s) found.`;

  books.sort((a, b) => {
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  books.forEach((book) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="book-title-cell"><span class="mobile-sr-label">Book: </span>${escapeHtml(book.title ?? '-')}</td>
      <td class="book-author-cell"><span class="mobile-sr-label">Author: </span>${escapeHtml(book.author ?? '-')}</td>
      <td class="book-year-cell"><span class="mobile-sr-label">Read year: </span><span class="badge">${escapeHtml(String(book.readYear ?? '-'))}</span></td>
    `;
    booksTableBody.appendChild(tr);
  });
}

async function loadBooks(filters = {}) {
  hideFeedback();
  resultsInfo.textContent = 'Loading books...';
  emptyState.classList.add('hidden');

  try {
    const queryString = buildQueryString(filters);
    const response = await fetch(`${apiBaseUrl}${endpoints.books}${queryString}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch books. Status ${response.status}`);
    }

    const data = await response.json();
    const books = Array.isArray(data) ? data : data.items ?? [];
    renderTable(books);
  } catch (error) {
    booksTableBody.innerHTML = '';
    emptyState.classList.remove('hidden');
    resultsInfo.textContent = 'Error while fetching data.';
    showFeedback('Could not load books. Check your AWS API URL in js/config.js.', 'error');
    console.error(error);
  }
}

filtersForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const filters = {
    title: document.getElementById('bookFilter').value,
    author: document.getElementById('authorFilter').value,
    readYear: document.getElementById('yearFilter').value
  };

  loadBooks(filters);
});

clearFiltersBtn.addEventListener('click', () => {
  filtersForm.reset();
  loadBooks();
});

reloadBooksBtn.addEventListener('click', () => loadBooks());

document.addEventListener('DOMContentLoaded', () => loadBooks());
