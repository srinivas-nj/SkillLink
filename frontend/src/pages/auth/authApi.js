export async function authRequest(path, body) {
  const response = await fetch(
    "http://localhost:5000/api/auth" + path,
    {
      method: body === undefined ? "GET" : "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      ...(body === undefined
        ? {}
        : { body: JSON.stringify(body) }),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Authentication failed");
  }

  return data;
}
