import {
	flexRender,
	type RowData,
	type TableFeatures,
	type Table as TanStackTable
} from "@tanstack/react-table";
import { cn } from "@repo/ui";

type DataTableProps<TFeatures extends TableFeatures, TData extends RowData> = {
	table: TanStackTable<TFeatures, TData>;
  className?: string;
};

export function DataTable<TFeatures extends TableFeatures, TData extends RowData>({
	table,
  className
}: DataTableProps<TFeatures, TData>) {
	return (
		<div className={cn(`overflow-hidden rounded-xl border border-zinc-200 bg-white`, className)}>
			<div className="overflow-x-auto">
				<table className="w-full caption-bottom text-sm">
					<thead className="border-b border-zinc-200 bg-zinc-50">
						{table.getHeaderGroups().map((headerGroup) => (
							<tr key={headerGroup.id}>
								{headerGroup.headers.map((header) => (
									<th
										key={header.id}
										colSpan={header.colSpan}
										scope="col"
										className="h-11 px-4 text-left text-xs font-medium uppercase tracking-wide text-zinc-500"
									>
										{header.isPlaceholder
											? null
											: flexRender(header.column.columnDef.header, header.getContext())}
									</th>
								))}
							</tr>
						))}
					</thead>

					<tbody className="divide-y divide-zinc-100">
						{table.getRowModel().rows.map((row) => (
							<tr
								key={row.id}
								className="transition-colors hover:bg-zinc-50 data-[state=selected]:bg-blue-50"
							>
								{row.getAllCells().map((cell) => (
									<td key={cell.id} className="px-4 py-3.5 text-zinc-700">
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}
