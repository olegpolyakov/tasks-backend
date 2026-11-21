export function text(data: number | string | object) {
    return {
        content: [{
            text: typeof data === 'object'
                ? JSON.stringify(data)
                : String(data),
            type: 'text'
        }]
    };
}