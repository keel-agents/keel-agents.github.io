/**
 * The "Set up a model" page: one section per kind of model Keel can connect,
 * and one per failure a model test can end in, with the fix.
 *
 * Checked against keel-agents/core: agentic-cli/src/agentic_cli/llm/registry.py
 * (the kinds, their labels, default addresses and what each needs) and
 * llm/recovery.py (the set-up steps and the fix for each failure, whose codes
 * are the section ids below). The app's Models page links to these ids, so
 * keep them as they are; add a new id rather than renaming one.
 *
 * Steps for another company's product (installing Ollama, creating an API key)
 * say only what that company's own page says, and link to it. Those links are
 * listed, with the date each was read, in external-links.json.
 */
import external from "./external-links.json";

export type LinkId = keyof typeof external.links;

export interface ExternalLink {
  url: string;
  label: string;
  checked: string;
}

export const LINKS = external.links as Record<LinkId, ExternalLink>;

export interface ModelKindDoc {
  /** The kind as Keel names it, and this section's id on the page. */
  id: string;
  /** What the app calls it on the Models page. */
  label: string;
  summary: string;
  /** Text with `backticks` shown as code. */
  steps: string[];
  /** Commands to type in a terminal, `keel` ones included. */
  commands: string[];
  links: LinkId[];
}

export const MODEL_KINDS: ModelKindDoc[] = [
  {
    id: "builtin",
    label: "Built-in model",
    summary: "A small model (Qwen2.5 0.5B, about 400 MB) that runs inside Keel. It works offline and answers simply. Nothing else to install.",
    steps: [
      "Download it once. In a terminal inside Keel, run `keel init builtin-model`. From the next beta build, the Models page has a Download button for it.",
      "On Platform, Models, choose Built-in model, then Connect and test.",
      "Running Keel from source rather than the app? Install its runtime too: `pip install llama-cpp-python`. The desktop app includes it.",
    ],
    commands: ["keel init builtin-model", "keel model add builtin"],
    links: [],
  },
  {
    id: "local",
    label: "Local runtime",
    summary: "A model server on your own computer, such as Ollama or LM Studio. Keel talks to it over the OpenAI API, so no key is needed and nothing leaves your computer.",
    steps: [
      "Install Ollama from its download page and open it once. It keeps running in the background.",
      "Download a model: `ollama pull llama3.2`. Any model the server lists works; `ollama list` shows them.",
      "On Platform, Models, choose Local runtime. Keel looks for Ollama and LM Studio and fills in the address and model it finds.",
      "Address: Ollama is `http://localhost:11434/v1`, LM Studio is `http://localhost:1234/v1`. Keep the `/v1` at the end.",
      "Model: the exact name the server lists, for example `llama3.2`. Then Connect and test.",
    ],
    commands: ["ollama pull llama3.2", "ollama list", "keel model detect", "keel model add local --model llama3.2"],
    links: ["ollama-download", "ollama-quickstart", "ollama-openai"],
  },
  {
    id: "lm-studio",
    label: "Local runtime (LM Studio)",
    summary: "LM Studio is set up the same way as Ollama, as a Local runtime.",
    steps: [
      "In LM Studio, download a model and load it.",
      "Start the server: on the Developer tab, switch on the server, or run `lms server start`.",
      "On Platform, Models, choose Local runtime, with the address `http://localhost:1234/v1` and the model's name as LM Studio shows it.",
    ],
    commands: ["lms server start"],
    links: ["lmstudio-server", "lmstudio-openai"],
  },
  {
    id: "anthropic",
    label: "Anthropic",
    summary: "Claude models, billed to your Anthropic account.",
    steps: [
      "Sign in to the Claude Console and create an API key. The Console shows the key only once, so copy it straight away.",
      "On Platform, Models, choose Anthropic, paste the key and pick a model. Keel keeps the key in `~/.keel/.env` on your computer only.",
    ],
    commands: ["keel model add anthropic --api-key <key>"],
    links: ["anthropic-key"],
  },
  {
    id: "openai",
    label: "OpenAI",
    summary: "GPT models, billed to your OpenAI account. API use is billed separately from ChatGPT.",
    steps: [
      "Create an API key on OpenAI's API keys page. OpenAI asks for a phone number that can be verified.",
      "Check the organization that owns the key has credit for the API.",
      "On Platform, Models, choose OpenAI, paste the key and pick a model.",
    ],
    commands: ["keel model add openai --api-key <key>"],
    links: ["openai-keys", "openai-quickstart"],
  },
  {
    id: "google-ai-studio",
    label: "Google AI Studio",
    summary: "Gemini models with an API key from Google AI Studio. Keel uses Google's OpenAI-compatible address for them.",
    steps: [
      "Create an API key in Google AI Studio.",
      "On Platform, Models, choose Google AI Studio, paste the key and pick a model. The address is filled in for you.",
    ],
    commands: ["keel model add google-ai-studio --api-key <key>"],
    links: ["gemini-openai"],
  },
  {
    id: "vertex-ai",
    label: "Google Vertex AI",
    summary: "Gemini on Google Cloud, signed in with your Google account instead of a key.",
    steps: [
      "Use a Google Cloud project with the Vertex AI API turned on. Google's project set-up guide walks through it.",
      "Install the gcloud CLI, then sign in for applications on this computer: `gcloud auth application-default login`.",
      "On Platform, Models, choose Google Vertex AI and enter the project id. Location is usually `us-central1`.",
    ],
    commands: ["gcloud auth application-default login", "keel model add vertex-ai --project <project-id>"],
    links: ["vertex-project", "gcloud-install", "gcloud-adc"],
  },
  {
    id: "openai-compatible",
    label: "OpenAI-compatible",
    summary: "Any service that speaks the OpenAI API: OpenRouter, Groq, Together, a vLLM server and others.",
    steps: [
      "Find the service's base URL, including its version path. OpenRouter's is `https://openrouter.ai/api/v1`.",
      "Create an API key with the service, if it needs one.",
      "On Platform, Models, choose OpenAI-compatible, and enter the address, the key and the model's exact id.",
    ],
    commands: ["keel model add openai-compatible --base-url <url> --model <model> --api-key <key>"],
    links: ["openrouter-quickstart", "openrouter-keys"],
  },
  {
    id: "huggingface",
    label: "Hugging Face",
    summary: "Models on Hugging Face's inference router, with an access token.",
    steps: [
      "Create a fine-grained access token with the permission \"Make calls to Inference Providers\".",
      "On Platform, Models, choose Hugging Face, paste the token and enter a model id that offers inference.",
    ],
    commands: ["keel model add huggingface --api-key <token> --model <model-id>"],
    links: ["hf-tokens", "hf-inference"],
  },
];

export interface FixDoc {
  /** The failure's code from Keel's diagnosis, and this section's id. */
  id: string;
  title: string;
  /** What the test said, roughly, so a reader can find their case. */
  looksLike: string;
  steps: string[];
  links: LinkId[];
}

export const MODEL_FIXES: FixDoc[] = [
  {
    id: "runtime-not-running",
    title: "Nothing is answering at that address",
    looksLike: "\"Cannot reach local\", \"Connection refused\", or no Ollama or LM Studio found",
    steps: [
      "Start the model server. Ollama: open the Ollama app, or run `ollama serve`. LM Studio: switch on the server on its Developer tab.",
      "Check the address. Ollama listens on `127.0.0.1` port 11434 unless `OLLAMA_HOST` says otherwise.",
      "Run `keel model detect` to see what Keel finds, then test again with `keel model test <id>`.",
    ],
    links: ["ollama-faq"],
  },
  {
    id: "model-not-pulled",
    title: "The server doesn't have that model",
    looksLike: "\"returned 404\" with \"model … not found, try pulling it first\"",
    steps: [
      "Download it: `ollama pull <model>`, or pick a model the server already has (`ollama list`).",
      "In LM Studio, download the model and load it first.",
    ],
    links: [],
  },
  {
    id: "wrong-address",
    title: "The server answered, but not at that address",
    looksLike: "\"returned 404\" with no mention of a model",
    steps: [
      "The address probably lacks `/v1` at the end. Ollama is `http://localhost:11434/v1`, LM Studio is `http://localhost:1234/v1`.",
      "From the next beta build, Keel adds the `/v1` to a local address for you.",
    ],
    links: [],
  },
  {
    id: "no-model",
    title: "No model is chosen for this connection",
    looksLike: "\"No model chosen for …\"",
    steps: [
      "Enter the model's exact name. For Ollama, `ollama list` shows them.",
      "No models yet? Download one first: `ollama pull llama3.2`.",
    ],
    links: [],
  },
  {
    id: "builtin-not-downloaded",
    title: "The built-in model isn't downloaded yet",
    looksLike: "\"Built-in model is not downloaded\"",
    steps: ["Download it once with `keel init builtin-model` (about 400 MB), then test it again."],
    links: [],
  },
  {
    id: "builtin-runtime-missing",
    title: "The built-in model's runtime is missing",
    looksLike: "\"llama-cpp-python is not available in this install\"",
    steps: [
      "The desktop app includes it, so update to the latest build.",
      "Running Keel from source: `pip install llama-cpp-python` in Keel's Python environment.",
    ],
    links: [],
  },
  {
    id: "builtin-cpu",
    title: "This processor can't run the built-in model's engine",
    looksLike: "\"can't run on this processor\" or \"Windows Error 0xc000001d\"",
    steps: [
      "Windows desktop builds up to December 2026 shipped an engine that needs AVX-512, which most Intel Core and older AMD processors lack. Nothing is wrong with the model or your computer, and there is nothing to install.",
      "Update Keel to the latest build. Its engine needs only AVX2, which Intel processors have had since 2013 and AMD since 2015.",
      "Until then, run a model with Ollama or LM Studio and connect it as a local model (see above).",
    ],
    links: [],
  },
  {
    id: "builtin-failed",
    title: "The built-in model couldn't answer",
    looksLike: "\"Built-in model inference failed\"",
    steps: ["The download may be damaged. Download it again with `keel init builtin-model --force`, then test it."],
    links: [],
  },
  {
    id: "no-key",
    title: "No API key is saved for this connection",
    looksLike: "\"No API key saved\" or \"API key not found\"",
    steps: ["Add the key on the connection in Platform, Models, or with `keel model add <kind> --api-key <key>`."],
    links: [],
  },
  {
    id: "key-refused",
    title: "The provider refused the API key",
    looksLike: "\"refused the key (401)\" or \"(403)\"",
    steps: [
      "Check the key is current and copied whole, then save it again.",
      "Check the account has credit or billing turned on.",
    ],
    links: [],
  },
  {
    id: "model-unknown",
    title: "The provider doesn't offer that model",
    looksLike: "\"model not found\" from a hosted provider",
    steps: ["Pick a model from the list, or check the id is spelled exactly as the provider names it."],
    links: [],
  },
  {
    id: "no-base-url",
    title: "The server address is missing",
    looksLike: "\"A base URL is required\" or \"No base URL set\"",
    steps: ["Enter the service's address, including its version path, such as `/v1`."],
    links: [],
  },
  {
    id: "timeout",
    title: "The model took too long to answer",
    looksLike: "\"did not answer in time\"",
    steps: [
      "A local server loads the model on its first call, which can take a minute. Test again.",
      "On a slower computer, pick a smaller model, such as `llama3.2:1b`.",
    ],
    links: [],
  },
  {
    id: "unreachable",
    title: "Keel couldn't reach the provider",
    looksLike: "\"Cannot reach …\" for a hosted provider",
    steps: [
      "Check this computer is online.",
      "Behind a proxy? Set `HTTPS_PROXY` for Keel, and `NO_PROXY=localhost,127.0.0.1` so local servers are reached directly.",
    ],
    links: [],
  },
  {
    id: "vertex",
    title: "Vertex AI couldn't answer",
    looksLike: "an error from Google Cloud",
    steps: [
      "Sign in again: `gcloud auth application-default login`.",
      "Check the project id, and that the Vertex AI API is on for that project.",
    ],
    links: ["gcloud-adc"],
  },
  {
    id: "unknown",
    title: "Something else went wrong",
    looksLike: "any other error",
    steps: [
      "Run `keel model test <id>` in a terminal inside Keel; it prints the whole error.",
      "From the next beta build, the Debug panel at the end of every page shows each action's error. Set `KEEL_LOG_LEVEL=DEBUG` in `~/.keel/.env` and restart Keel for the full details.",
    ],
    links: [],
  },
];
