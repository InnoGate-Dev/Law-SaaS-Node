const event = 'data: {"type": "token", "content": "hello"}\r\n\r\n';
let lineBuffer = '';
lineBuffer += event.replace(/\r/g, '');
let boundary;
while ((boundary = lineBuffer.indexOf('\n\n')) !== -1) {
  const completeEvent = lineBuffer.slice(0, boundary + 2);
  lineBuffer = lineBuffer.slice(boundary + 2);
  for (const line of completeEvent.split('\n')) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.substring(6).trim());
      console.log("Parsed successfully:", data);
    }
  }
}
