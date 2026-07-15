const fs = require('fs');
const path = '/run/media/umayangaathapaththu/Personal_Project/law-agent/app/saas-starter/app/api/chat/route.ts';
let code = fs.readFileSync(path, 'utf8');

const startMarker = "// ── Phase 1: Fully consume the agent SSE stream ──────────────────────────";
const endMarker = "} catch (error: unknown) {";

const startIndex = code.indexOf(startMarker);
const endIndex = code.lastIndexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
    console.error("Markers not found");
    process.exit(1);
}

const replacement = `// ── Phase 1: Stream SSE events to client directly ────────────────────────
    logger.info("chat", "Phase 1 started — streaming SSE to client", {
      requestId,
      userId: user.id,
      conversationId: resolvedConversationId,
    });

    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const reader = agentStreamResponse.body.getReader();
    let fullAssistantContent = "";

    const stream = new ReadableStream({
      async start(controller) {
        // Always send metadata first so the frontend knows the conversationId
        controller.enqueue(
          encoder.encode(
            \`data: \${JSON.stringify({ type: "metadata", conversationId: resolvedConversationId })}\\n\\n\`,
          ),
        );

        let lineBuffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Stream chunk immediately to the client
            controller.enqueue(value);

            // Decode chunk to build the full content for DB saving
            lineBuffer += decoder.decode(value, { stream: true });
            let boundary: number;
            while ((boundary = lineBuffer.indexOf("\\n\\n")) !== -1) {
              const completeEvent = lineBuffer.slice(0, boundary + 2);
              lineBuffer = lineBuffer.slice(boundary + 2);

              for (const line of completeEvent.split("\\n")) {
                if (!line.startsWith("data: ")) continue;
                try {
                  const data = JSON.parse(line.substring(6));
                  if (data.type === "token" && data.content) {
                    fullAssistantContent += data.content;
                  } else if (
                    data.type === "structured_output" &&
                    data.content?.full_answer &&
                    !fullAssistantContent
                  ) {
                    fullAssistantContent = data.content.full_answer;
                  }
                } catch {
                  // Ignore JSON parse errors for incomplete parts
                }
              }
            }
          }
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          logger.error("chat", "Stream reader error", {
            requestId,
            userId: user.id,
            conversationId: resolvedConversationId,
            error: errMsg,
          });
          controller.enqueue(
            encoder.encode(
              \`data: \${JSON.stringify({
                type: "error",
                content: "The connection to the AI agent was interrupted. Please try again.",
                code: "STREAM_READ_ERROR",
              })}\\n\\n\`,
            ),
          );
        } finally {
          clearTimeout(streamTimeout);
          controller.close();
          
          // Phase 2: Save assistant message to DB after stream finishes
          if (fullAssistantContent) {
            try {
              const assistantSeq = await getNextSeq(resolvedConversationId);
              await saveMessage({
                conversationId: resolvedConversationId,
                role: "assistant",
                content: fullAssistantContent,
                seq: assistantSeq,
              });
              logger.info("chat", "Phase 2 — assistant message saved successfully", {
                requestId,
                userId: user.id,
                conversationId: resolvedConversationId,
                seq: assistantSeq,
                contentLen: fullAssistantContent.length,
              });
            } catch (dbErr: unknown) {
              const dbErrMsg = dbErr instanceof Error ? dbErr.message : String(dbErr);
              logger.error("chat", "Phase 2 — FAILED to save assistant message", {
                requestId,
                userId: user.id,
                conversationId: resolvedConversationId,
                error: dbErrMsg,
              });
            }
          }
        }
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  `;

const newCode = code.substring(0, startIndex) + replacement + code.substring(endIndex);
fs.writeFileSync(path, newCode);
console.log("Updated route.ts");
