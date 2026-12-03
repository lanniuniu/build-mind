
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * 合并 className，并自动处理 Tailwind CSS 类名冲突。
 *
 * 示例：
 * cn("px-2 py-1", "px-4")
 * 结果： "py-1 px-4"
 *
 * 支持条件样式：
 * cn("text-sm", isActive && "text-primary")
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
