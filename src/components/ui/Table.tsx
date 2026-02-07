import React from 'react';

export interface Column<T> {
  /** The content to display in the table header. Can be a string or JSX. */
  header: React.ReactNode;
  /** The key from the data object to access for this column's cell value. */
  accessor?: keyof T;
  /** A custom render function for the cell content. Receives the full row data. */
  render?: (row: T) => React.ReactNode;
  /** Optional Tailwind CSS classes for the header (th) and data cells (td) of this column. */
  className?: string;
}

interface TableProps<T> {
  /** An array defining the columns of the table. */
  columns: Column<T>[];
  /** An array of data objects, where each object represents a row. */
  data: T[];
  /** Optional Tailwind CSS classes for the main table element. */
  className?: string;
  /** Optional callback function invoked when a table row is clicked. Receives the clicked row's data. */
  onRowClick?: (row: T) => void;
  /** A function to extract a unique key for each row. Defaults to `row.id` if available, otherwise uses index. */
  rowKeyExtractor?: (row: T, index: number) => string | number;
  /** Message to display when the data array is empty. Defaults to 'No data available'. */
  emptyMessage?: React.ReactNode;
}

/**
 * A reusable Table component for displaying tabular data with customizable columns and row click handling.
 * It supports custom rendering for cells and provides an empty state message.
 */
export function Table<T extends { id?: string | number }>({
  columns,
  data,
  className = '',
  onRowClick,
  rowKeyExtractor,
  emptyMessage = 'No data available',
}: TableProps<T>) {
  const getRowKey = React.useCallback(
    (row: T, index: number) => {
      if (rowKeyExtractor) {
        return rowKeyExtractor(row, index);
      }
      return row.id !== undefined ? row.id : index;
    },
    [rowKeyExtractor]
  );

  return (
    <div className={`overflow-x-auto rounded-lg border border-gray-200 shadow-sm ${className}`}>
      <table className="min-w-full divide-y divide-gray-200 bg-white">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${column.className || ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-4 text-center text-sm text-gray-500">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr
                key={getRowKey(row, rowIndex)}
                className={`
                  ${onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
                  ${rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                `}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${column.className || ''}`}
                  >
                    {column.render ? column.render(row) : (column.accessor ? String(row[column.accessor]) : null)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
