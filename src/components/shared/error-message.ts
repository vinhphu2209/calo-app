import type { ErrorCode } from "@/lib/domain";

const MESSAGES: Record<ErrorCode, string> = {
  invalid_input: "Thông tin chưa hợp lệ, bạn kiểm tra lại nhé.",
  unauthenticated: "Phiên đăng nhập đã hết hạn, bạn đăng nhập lại nhé.",
  invalid_credentials: "Email hoặc mật khẩu chưa đúng.",
  not_found: "Không tìm thấy dữ liệu này.",
  name_taken: "Tên này đã có rồi, bạn chọn tên khác nhé.",
  food_in_use: "Món này đã có trong nhật ký nên không xóa được. Bạn có thể ẩn món.",
  unexpected: "Có lỗi xảy ra, bạn thử lại nhé.",
};

/** Vietnamese message for an error code returned by a server action. */
export function errorMessage(code: ErrorCode): string {
  return MESSAGES[code];
}
