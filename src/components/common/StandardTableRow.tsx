import { ReactNode, useState } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from "lucide-react";
import { useConfirmation } from "@/hooks/use-confirmation";

interface TableRowAction {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  variant?: "default" | "destructive";
  disabled?: boolean;
}

interface StandardTableRowProps<T> {
  item: T;
  index: number;
  columns: Array<{
    key: keyof T;
    render: (item: T) => ReactNode;
    header: string;
    className?: string;
  }>;
  actions?: TableRowAction[];
  onDelete?: (item: T) => void;
  isProcessing?: boolean;
  processingId?: string;
}

export function StandardTableRow<T extends { id: string }>({
  item,
  index,
  columns,
  actions,
  onDelete,
  isProcessing,
  processingId,
}: StandardTableRowProps<T>) {
  const confirm = useConfirmation();
  const [localProcessingId, setLocalProcessingId] = useState<string | null>(null);
  const isItemProcessing = isProcessing || localProcessingId === item.id;

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: "Delete item?",
      description: "This action cannot be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (confirmed && onDelete) {
      onDelete(item);
    }
  };

  return (
    <TableRow key={item.id} className={isItemProcessing ? "animate-pulse" : ""}>
      {columns.map((column, colIndex) => (
        <TableCell key={colIndex} className={column.className}>
          {isItemProcessing && colIndex < 3 ? (
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          ) : (
            column.render(item)
          )}
        </TableCell>
      ))}
      
      <TableCell>
        <div className="flex items-center justify-end gap-2">
          {actions?.map((action, actionIndex) => (
            <Button
              key={actionIndex}
              variant={action.variant || "outline"}
              size="sm"
              onClick={action.onClick}
              disabled={action.disabled || isItemProcessing}
              aria-label={action.label}
            >
              {isItemProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : action.icon ? (
                action.icon
              ) : (
                action.label
              )}
            </Button>
          ))}
          {onDelete && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={isItemProcessing}
              aria-label="Delete item"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}