import { WikiJsAgent } from "./agent.js";
import readline from "readline";

// Создание интерфейса для чтения ввода пользователя
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Настройка типа для ответа модели с поддержкой инструментов
interface LLMResponse {
  content?: string;
  tool_calls?: Array<{
    id: string;
    function: {
      name: string;
      arguments: string;
    };
  }>;
}

// Главная функция демонстрационного агента
async function runDemoAgent() {
  // Инициализация агента для работы с Wiki.js через MCP
  console.log("Initializing demo agent for Wiki.js...");
  const mcpUrl = process.env.MCP_URL || "http://localhost:8000";

  const agent = new WikiJsAgent(
    mcpUrl,
    "You are a helper for working with Wiki.js. You answer user questions about Wiki content, " +
      "using available tools for searching and retrieving information. " +
      "Use tools when needed to get up-to-date information from Wiki."
  );

  try {
    // Проверка соединения с MCP сервером
    console.log(`Connecting to MCP server at: ${mcpUrl}`);
    await agent.initialize();

    const health = await agent.checkHealth();
    console.log(`MCP server status: ${health.status} - ${health.message}`);

    if (health.status !== "ok") {
      console.error(
        "Failed to connect to MCP server. Make sure the server is running."
      );
      process.exit(1);
    }

    console.log(`Loaded ${agent.getTools().length} tools.`);
    console.log("Demo agent is ready!\n");

    // Бесконечный цикл для взаимодействия с пользователем
    await chatLoop(agent);
  } catch (error) {
    console.error("Error initializing demo agent:", error);
    process.exit(1);
  }
}

// Функция для имитации запроса к LLM
async function simulateLLMCall(
  prompt: string,
  tools: any[]
): Promise<LLMResponse> {
  console.log("\nLLM request simulation...");

  // Это имитация ответа LLM. В реальном приложении здесь был бы запрос к API моделей

  // Простая логика для демонстрации работы с инструментами
  if (
    prompt.toLowerCase().includes("find") ||
    prompt.toLowerCase().includes("search")
  ) {
    const searchTerm = prompt
      .split(" ")
      .slice(1)
      .join(" ")
      .replace(/['"]/g, "");
    return {
      tool_calls: [
        {
          id: "call_" + Date.now(),
          function: {
            name: "search_pages",
            arguments: JSON.stringify({ query: searchTerm }),
          },
        },
      ],
    };
  } else if (
    prompt.toLowerCase().includes("list") ||
    prompt.toLowerCase().includes("all pages")
  ) {
    return {
      tool_calls: [
        {
          id: "call_" + Date.now(),
          function: {
            name: "list_pages",
            arguments: JSON.stringify({ limit: 10 }),
          },
        },
      ],
    };
  } else if (
    prompt.toLowerCase().includes("page") &&
    prompt.toLowerCase().includes("id")
  ) {
    // Извлекаем ID из запроса
    const matches = prompt.match(/id\s*[=:]\s*(\d+)/i);
    const id = matches ? parseInt(matches[1]) : 1;
    return {
      tool_calls: [
        {
          id: "call_" + Date.now(),
          function: {
            name: "get_page",
            arguments: JSON.stringify({ id }),
          },
        },
      ],
    };
  } else if (
    prompt.toLowerCase().includes("content") ||
    prompt.toLowerCase().includes("content")
  ) {
    // Извлекаем ID из запроса
    const matches = prompt.match(/id\s*[=:]\s*(\d+)/i);
    const id = matches ? parseInt(matches[1]) : 1;
    return {
      tool_calls: [
        {
          id: "call_" + Date.now(),
          function: {
            name: "get_page_content",
            arguments: JSON.stringify({ id }),
          },
        },
      ],
    };
  } else {
    // Для других запросов просто возвращаем текстовый ответ
    return {
      content:
        "I don't understand how to perform this request. You can ask about page search, viewing a page list, or getting a page by ID.",
    };
  }
}

// Функция для имитации ответа на основе результатов вызова инструментов
function simulateResponseFromToolResults(results: any[]): string {
  // Здесь должна быть логика для обработки результатов инструментов
  // и формирования ответа пользователю

  const firstResult = results[0];

  if (!firstResult) {
    return "Sorry, unable to retrieve results.";
  }

  const content = JSON.parse(firstResult.content);

  if (firstResult.name === "search_pages") {
    if (content.error) {
      return `Error during search: ${content.error}`;
    }

    if (!content.length) {
      return "No results found for your query.";
    }

    return (
      `The following pages were found (${content.length}):\n` +
      content
        .map(
          (page: any, i: number) =>
            `${i + 1}. "${page.title}" (ID: ${page.id}, path: ${page.path})`
        )
        .join("\n")
    );
  }

  if (firstResult.name === "list_pages") {
    if (content.error) {
      return `Error retrieving page list: ${content.error}`;
    }

    if (!content.length) {
      return "There are no pages in the Wiki.";
    }

    return (
      `Page list (${content.length}):\n` +
      content
        .map(
          (page: any, i: number) => `${i + 1}. "${page.title}" (ID: ${page.id})`
        )
        .join("\n")
    );
  }

  if (firstResult.name === "get_page") {
    if (content.error) {
      return `Error retrieving page: ${content.error}`;
    }

    return (
      `Page information:\n` +
      `Title: ${content.title}\n` +
      `ID: ${content.id}\n` +
      `Path: ${content.path}\n` +
      `Description: ${content.description || "No description"}\n` +
      `Created: ${new Date(content.createdAt).toLocaleString()}\n` +
      `Updated: ${new Date(content.updatedAt).toLocaleString()}`
    );
  }

  if (firstResult.name === "get_page_content") {
    if (content.error) {
      return `Error retrieving page content: ${content.error}`;
    }

    return `Page content:\n\n${content.content}`;
  }

  return `Results received from tool ${
    firstResult.name
  }: ${JSON.stringify(content, null, 2)}`;
}

// Цикл чата для взаимодействия с пользователем
async function chatLoop(agent: WikiJsAgent) {
  while (true) {
    // Получаем запрос от пользователя
    const userPrompt = await askQuestion(
      '\nEnter query (or "exit" to quit): '
    );

    if (
      userPrompt.toLowerCase() === "exit" ||
      userPrompt.toLowerCase() === "exit"
    ) {
      console.log("Demo agent shutdown...");
      break;
    }

    // Создаем запрос к LLM
    const tools = agent.getTools();

    // Имитируем вызов LLM
    const llmResponse = await simulateLLMCall(userPrompt, tools);

    if (llmResponse.content) {
      // Просто текстовый ответ
      console.log(`\nResponse: ${llmResponse.content}`);
    } else if (llmResponse.tool_calls && llmResponse.tool_calls.length > 0) {
      // Есть вызовы инструментов
      console.log("\nTools needed for response...");

      // Обработка вызовов инструментов
      const toolResults = await agent.processLLMResponse(llmResponse);

      // Имитация формирования ответа на основе результатов
      const finalResponse = simulateResponseFromToolResults(toolResults);
      console.log(`\nResponse: ${finalResponse}`);
    }
  }

  // Закрываем интерфейс чтения ввода
  rl.close();
}

// Вспомогательная функция для запроса ввода от пользователя
function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

// Запуск демонстрационного агента
runDemoAgent().catch((error) => {
  console.error("Critical error:", error);
  process.exit(1);
});
