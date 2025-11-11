/**
 * Mock Web Worker for testing in Node.js environment
 *
 * Web Workers are browser-only APIs and don't exist in Node.js/Vitest.
 * This mock allows us to test worker-dependent code in unit tests.
 */

// Store the last created worker instance for test access
let lastWorkerInstance: MockWorker | null = null;

export class MockWorker implements Worker {
	onmessage: ((this: AbstractWorker, ev: MessageEvent) => any) | null = null;
	onmessageerror: ((this: AbstractWorker, ev: MessageEvent) => any) | null = null;
	onerror: ((this: AbstractWorker, ev: ErrorEvent) => any) | null = null;

	private messageHandlers: Array<(event: MessageEvent) => void> = [];
	private errorHandlers: Array<(event: ErrorEvent) => void> = [];

	constructor(scriptURL: string | URL, options?: WorkerOptions) {
		// Mock constructor - doesn't actually load worker script
		// Store this instance as the last created worker
		lastWorkerInstance = this;
	}

	postMessage(message: any, transfer?: Transferable[]): void;
	postMessage(message: any, options?: StructuredSerializeOptions): void;
	postMessage(message: any, transferOrOptions?: any): void {
		// Simulate async message processing
		setTimeout(() => {
			if (this.onmessage) {
				const event = new MessageEvent('message', { data: message });
				this.onmessage.call(this, event);
			}

			this.messageHandlers.forEach(handler => {
				const event = new MessageEvent('message', { data: message });
				handler(event);
			});
		}, 0);
	}

	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: boolean | AddEventListenerOptions
	): void {
		if (type === 'message' && typeof listener === 'function') {
			this.messageHandlers.push(listener as (event: MessageEvent) => void);
		} else if (type === 'error' && typeof listener === 'function') {
			this.errorHandlers.push(listener as (event: ErrorEvent) => void);
		}
	}

	removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: boolean | EventListenerOptions
	): void {
		if (type === 'message' && typeof listener === 'function') {
			const index = this.messageHandlers.indexOf(listener as (event: MessageEvent) => void);
			if (index > -1) {
				this.messageHandlers.splice(index, 1);
			}
		} else if (type === 'error' && typeof listener === 'function') {
			const index = this.errorHandlers.indexOf(listener as (event: ErrorEvent) => void);
			if (index > -1) {
				this.errorHandlers.splice(index, 1);
			}
		}
	}

	dispatchEvent(event: Event): boolean {
		if (event.type === 'message' && this.onmessage) {
			this.onmessage.call(this, event as MessageEvent);
			return true;
		}
		if (event.type === 'error' && this.onerror) {
			this.onerror.call(this, event as ErrorEvent);
			return true;
		}
		return false;
	}

	terminate(): void {
		// Cleanup
		this.onmessage = null;
		this.onerror = null;
		this.onmessageerror = null;
		this.messageHandlers = [];
		this.errorHandlers = [];
	}

	// Helper method to simulate worker sending a message back
	simulateMessage(data: any): void {
		if (this.onmessage) {
			const event = new MessageEvent('message', { data });
			this.onmessage.call(this, event);
		}
	}

	// Helper method to simulate worker error
	simulateError(message: string): void {
		if (this.onerror) {
			const event = new ErrorEvent('error', { message });
			this.onerror.call(this, event);
		}
	}
}

/**
 * Setup Worker mock globally for tests
 * Call this in test setup file or individual test files
 */
export function setupWorkerMock(): void {
	global.Worker = MockWorker as any;
	lastWorkerInstance = null;
}

/**
 * Cleanup Worker mock after tests
 */
export function cleanupWorkerMock(): void {
	delete (global as any).Worker;
	lastWorkerInstance = null;
}

/**
 * Get the last created Worker instance for testing
 */
export function getLastWorkerInstance(): Worker | null {
	return lastWorkerInstance;
}
