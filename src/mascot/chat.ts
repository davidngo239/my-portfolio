export interface ChatMessage { role: 'user' | 'assistant'; content: string }

// shortcut: only inline bold and code, upgrade to a Markdown renderer for rich documents.
export function chatTextParts(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).flatMap((part, index) => {
    if (!part) return [];
    if (index % 2 === 0) return [{ kind: 'text', text: part }];
    return part.startsWith('**') ? [{ kind: 'bold', text: part.slice(2, -2) }] : [{ kind: 'code', text: part.slice(1, -1) }];
  });
}
export interface MascotChatProvider {
  label: string;
  sendMessage(message: string, history: ChatMessage[], signal: AbortSignal): Promise<string>;
  streamMessage?(message: string, history: ChatMessage[], signal: AbortSignal): AsyncIterable<string>;
}
export function abortable<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason || new Error('Đã hủy yêu cầu.'));
    signal.addEventListener('abort', abort, { once: true });
    // Attach both handlers even when already aborted, so late provider failures are consumed.
    operation.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, error => { signal.removeEventListener('abort', abort); reject(error); });
    if (signal.aborted) { signal.removeEventListener('abort', abort); abort(); }
  });
}
export const demoChatProvider: MascotChatProvider = {
  label: 'Demo · không kết nối AI',
  async sendMessage(message, _history, signal) {
    signal.throwIfAborted();
    if (/chào|hello|hi\b/i.test(message)) return 'Chào bạn! Mình là Bii, bạn đồng hành trong studio. Đây là hội thoại demo, chưa kết nối AI.';
    if (/work|dự án|project/i.test(message)) return 'Bạn có thể chọn Work trên thanh điều hướng để xem các dự án của Anh. Mình vẫn ở đây khi bạn đổi chương!';
    return 'Mình đang ở chế độ demo nên chỉ trả lời theo kịch bản có sẵn. Bạn có thể khám phá About, Work, Milestones hoặc Connect trên thanh điều hướng.';
  },
};
