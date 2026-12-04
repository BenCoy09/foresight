export const post = (a: string, b: any = {}) => fetch("/api/" + a, { method: "POST", body: JSON.stringify(b) }).then((r) => r.json());
