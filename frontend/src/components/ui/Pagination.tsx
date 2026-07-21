import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage = 10,
}) => {
  if (totalPages <= 1) return null;

  const startRange = (currentPage - 1) * itemsPerPage + 1;
  const endRange = Math.min(currentPage * itemsPerPage, totalItems || totalPages * itemsPerPage);

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-white select-none">
      {/* Items Range Info */}
      <div className="text-xs font-semibold text-slate-500">
        {totalItems ? (
          <>
            Showing <span className="text-slate-800 font-bold">{startRange}</span> to{' '}
            <span className="text-slate-800 font-bold">{endRange}</span> of{' '}
            <span className="text-slate-800 font-bold">{totalItems}</span> members
          </>
        ) : (
          <>
            Page <span className="text-slate-800 font-bold">{currentPage}</span> of{' '}
            <span className="text-slate-800 font-bold">{totalPages}</span>
          </>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="h-8 w-8 !p-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {Array.from({ length: totalPages }).map((_, idx) => {
          const pageNum = idx + 1;
          // Render only current, first, last, and immediate surrounding pages
          if (
            pageNum === 1 ||
            pageNum === totalPages ||
            (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
          ) {
            return (
              <Button
                key={pageNum}
                variant={currentPage === pageNum ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onPageChange(pageNum)}
                className={`h-8 w-8 !p-0 ${
                  currentPage === pageNum ? '' : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                {pageNum}
              </Button>
            );
          } else if (pageNum === 2 || pageNum === totalPages - 1) {
            return (
              <span key={pageNum} className="px-1 text-slate-400 text-xs select-none">
                ...
              </span>
            );
          }
          return null;
        })}

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 !p-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
