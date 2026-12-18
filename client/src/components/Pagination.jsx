import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPageItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const items = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) items.push('start-ellipsis');
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < total - 1) items.push('end-ellipsis');
  items.push(total);

  return items;
}

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || !pagination.total || pagination.totalPages <= 1) return null;

  const { page, totalPages, total, limit } = pagination;
  const firstItem = (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination-summary">
        Showing <strong>{firstItem}</strong>–<strong>{lastItem}</strong> of <strong>{total}</strong>
      </p>

      <div className="pagination-controls">
        <button
          type="button"
          className="page-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={!pagination.hasPrevPage}
          aria-label="Previous page"
        >
          <ChevronLeft size={17} />
        </button>

        {getPageItems(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <button
              type="button"
              key={item}
              className={`page-btn ${item === page ? 'is-active' : ''}`}
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              aria-label={`Page ${item}`}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="page-ellipsis" aria-hidden="true">
              …
            </span>
          )
        )}

        <button
          type="button"
          className="page-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={!pagination.hasNextPage}
          aria-label="Next page"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </nav>
  );
}
