/** Generated from the AI series runbooks (§2a facts). Each claim on a page traces back to one of these. */
export const SOURCES: Record<string, { claim: string; src: string; url?: string }[]> = {
 "a00": [
  {
   "claim": "84% of developers use or plan to use AI tools in their development process (2025)",
   "src": "Stack Overflow 2025 Developer Survey, AI section (survey.stackoverflow.co/2025/ai); press release stackoverflow.co/company/press/archive/stack-overflow-2025-developer-survey/",
   "url": "https://survey.stackoverflow.co/2025/ai"
  },
  {
   "claim": "46% of developers distrust the accuracy of AI tools' output (2025)",
   "src": "Stack Overflow 2025 Developer Survey, AI section"
  },
  {
   "claim": "'≈ 2 s', '1 million people', '< 1¢ a question' are design targets, not measurements",
   "src": "Series plan (targets for Ask TixRush)"
  },
  {
   "claim": "2 million fans in 10 minutes",
   "src": "Season 1's TixRush flash sale (S1 E04)"
  }
 ],
 "a01": [
  {
   "claim": "GPT-3 has 175 billion parameters",
   "src": "Brown et al., 'Language Models are Few-Shot Learners' (2020), arXiv:2005.14165",
   "url": "https://arxiv.org/abs/2005.14165"
  },
  {
   "claim": "Language models are trained to predict the next token and generate text one token at a time",
   "src": "Brown et al. (2020); standard autoregressive LM definition"
  },
  {
   "claim": "Chat models get extra training on instruction-following examples and human preference ratings",
   "src": "Ouyang et al., 'Training language models to follow instructions with human feedback' (2022), arXiv:2203.02155",
   "url": "https://arxiv.org/abs/2203.02155"
  },
  {
   "claim": "Models can produce fluent but false statements (hallucination)",
   "src": "Ji et al., 'Survey of Hallucination in Natural Language Generation' (2023), ACM Computing Surveys"
  },
  {
   "claim": "Candidate probabilities on screen",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a02": [
  {
   "claim": "In English, 1 token ≈ 4 characters ≈ ¾ of a word; 100 tokens ≈ 75 words",
   "src": "OpenAI Help Center, 'What are tokens and how to count them?'"
  },
  {
   "claim": "Models are stateless between requests; chat apps resend the conversation",
   "src": "OpenAI / Anthropic API docs (messages arrays sent each request)"
  },
  {
   "claim": "Providers price input and output tokens separately; output is typically priced higher",
   "src": "Provider pricing pages (OpenAI, Anthropic, Google); check ratios at scripting time"
  },
  {
   "claim": "Performance degrades when relevant information is in the middle of long contexts",
   "src": "Liu et al., 'Lost in the Middle: How Language Models Use Long Contexts' (2023), arXiv:2307.03172",
   "url": "https://arxiv.org/abs/2307.03172"
  },
  {
   "claim": "Context windows are often large enough for several books",
   "src": "Provider model pages (check current sizes in the script week; keep the narration qualitative)"
  },
  {
   "claim": "Example token splits and IDs",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a03": [
  {
   "claim": "Chat APIs accept a system prompt / system message separate from user messages",
   "src": "OpenAI and Anthropic API docs (messages with system role / system parameter)"
  },
  {
   "claim": "Temperature controls sampling randomness; lower = more deterministic",
   "src": "OpenAI and Anthropic API reference (temperature parameter)"
  },
  {
   "claim": "APIs can constrain output to a JSON schema (structured outputs)",
   "src": "OpenAI 'Structured Outputs' docs (Aug 2024 launch); Anthropic tool use / JSON output docs"
  },
  {
   "claim": "System prompts are not a security boundary",
   "src": "OWASP LLM01:2025 Prompt Injection (genai.owasp.org/llmrisk/llm01-prompt-injection/)",
   "url": "https://genai.owasp.org/llmrisk/llm01-prompt-injection/"
  },
  {
   "claim": "9 of 10 replies, JSON values, policy text",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a04": [
  {
   "claim": "Model APIs can stream generated tokens over an open HTTP connection (server-sent events)",
   "src": "OpenAI API docs 'Streaming'; Anthropic API docs 'Streaming messages'"
  },
  {
   "claim": "API responses report input and output token usage",
   "src": "OpenAI and Anthropic API reference (usage fields)"
  },
  {
   "claim": "Providers enforce requests-per-minute and tokens-per-minute limits and return HTTP 429; recommended handling is exponential backoff",
   "src": "OpenAI 'Rate limits' guide; Anthropic 'Rate limits' docs"
  },
  {
   "claim": "Retries without backoff cause retry storms",
   "src": "Season 1 (E12/E13 retry storm); AWS Architecture Blog 'Exponential Backoff and Jitter' (2015)"
  },
  {
   "claim": "10 s, 0.5 s, token counts, prices, retry delays",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a05": [
  {
   "claim": "ChatGPT reached 900 million weekly active users (announced by OpenAI, 27 Feb 2026)",
   "src": "TechCrunch, 'ChatGPT reaches 900M weekly active users' (27 Feb 2026); re-check for a newer official figure in the script week"
  },
  {
   "claim": "OpenAI publishes usage policies; automated systems check content",
   "src": "OpenAI Usage Policies (openai.com/policies/usage-policies); OpenAI moderation docs",
   "url": "https://openai.com/policies/usage-policies"
  },
  {
   "claim": "Responses stream token by token",
   "src": "OpenAI API docs 'Streaming'"
  },
  {
   "claim": "ChatGPT memory can save facts across conversations when enabled",
   "src": "OpenAI Help Center, 'Memory FAQ'"
  },
  {
   "claim": "ChatGPT can use tools such as web search",
   "src": "OpenAI Help Center, 'ChatGPT search'"
  },
  {
   "claim": "Model servers batch requests on GPUs",
   "src": "General serving practice (Kwon et al., vLLM, 2023, arXiv:2309.06180); not a claim about OpenAI's specific design",
   "url": "https://arxiv.org/abs/2309.06180"
  }
 ],
 "a06": [
  {
   "claim": "RAG combines a retriever with a generator, putting retrieved passages in the model's input",
   "src": "Lewis et al., 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks' (NeurIPS 2020), arXiv:2005.11401",
   "url": "https://arxiv.org/abs/2005.11401"
  },
  {
   "claim": "Fine-tuning is better suited to style/format than to injecting changing facts",
   "src": "OpenAI 'Fine-tuning' guide (use cases: style, tone, format); Anthropic docs on when to fine-tune vs retrieve"
  },
  {
   "claim": "Long inputs: cost, latency, lost-in-the-middle",
   "src": "A02 facts; Liu et al. (2023), arXiv:2307.03172",
   "url": "https://arxiv.org/abs/2307.03172"
  },
  {
   "claim": "400 articles, section numbers, passage titles",
   "src": "Illustrative (TixRush is fictional), labeled 'example'"
  }
 ],
 "a07": [
  {
   "claim": "Google's Search index contains hundreds of billions of webpages and is well over 100,000,000 GB",
   "src": "Google, 'How Search works: Organizing information' (google.com/search/howsearchworks)",
   "url": "https://google.com/search/howsearchworks"
  },
  {
   "claim": "BM25: a probabilistic ranking function combining term frequency, inverse document frequency and length normalization",
   "src": "Robertson & Zaragoza, 'The Probabilistic Relevance Framework: BM25 and Beyond' (2009)"
  },
  {
   "claim": "Elasticsearch and OpenSearch use inverted indexes and BM25 as the default similarity",
   "src": "Elasticsearch docs 'Similarity module' (BM25 default); OpenSearch docs"
  },
  {
   "claim": "Document IDs, scores, timings, booking reference",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a08": [
  {
   "claim": "Word vectors where vector('king') − vector('man') + vector('woman') is closest to vector('queen')",
   "src": "Mikolov et al., 'Efficient Estimation of Word Representations in Vector Space' (2013), arXiv:1301.3781",
   "url": "https://arxiv.org/abs/1301.3781"
  },
  {
   "claim": "Sentence embedding models trained so semantically similar sentences are close (contrastive / siamese training on pairs)",
   "src": "Reimers & Gurevych, 'Sentence-BERT' (2019), arXiv:1908.10084",
   "url": "https://arxiv.org/abs/1908.10084"
  },
  {
   "claim": "Embeddings have hundreds to thousands of dimensions",
   "src": "Embedding model docs (e.g. OpenAI text-embedding-3: 1,536 / 3,072 dims); check in the script week"
  },
  {
   "claim": "Embeddings from different models aren't comparable; changing models requires re-embedding",
   "src": "Provider embedding docs; owner's search course §5.6 (topic only)"
  },
  {
   "claim": "Similarity scores and coordinates",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a09": [
  {
   "claim": "HNSW: hierarchical navigable small world graphs, multi-layer proximity graph with greedy search from the top layer",
   "src": "Malkov & Yashunin, 'Efficient and robust approximate nearest neighbor search using HNSW graphs' (2016), arXiv:1603.09320",
   "url": "https://arxiv.org/abs/1603.09320"
  },
  {
   "claim": "Inverted-file (clustered) indexes with product quantization compress vectors to short codes",
   "src": "Jégou, Douze & Schmid, 'Product Quantization for Nearest Neighbor Search' (IEEE TPAMI 2011); FAISS docs"
  },
  {
   "claim": "PostgreSQL can store and search vectors with the pgvector extension (HNSW and IVFFlat indexes)",
   "src": "pgvector README (github.com/pgvector/pgvector)",
   "url": "https://github.com/pgvector/pgvector"
  },
  {
   "claim": "Recall 9/10, ~0.01% points checked, ms timings",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a10": [
  {
   "claim": "Contextual Embeddings + Contextual BM25 reduced top-20 retrieval failures by 49%; adding reranking, by 67% (Anthropic's tests)",
   "src": "Anthropic, 'Introducing Contextual Retrieval' (19 Sep 2024), anthropic.com/news/contextual-retrieval",
   "url": "https://anthropic.com/news/contextual-retrieval"
  },
  {
   "claim": "Reciprocal rank fusion merges ranked lists by summing 1/(k + rank)",
   "src": "Cormack, Clarke & Büttcher, 'Reciprocal Rank Fusion outperforms Condorcet…' (SIGIR 2009)"
  },
  {
   "claim": "Cross-encoder rerankers read query and passage together; more accurate but slower than bi-encoders",
   "src": "Nogueira & Cho, 'Passage Re-ranking with BERT' (2019), arXiv:1901.04085",
   "url": "https://arxiv.org/abs/1901.04085"
  },
  {
   "claim": "Access control must be enforced in retrieval, not by the prompt",
   "src": "OWASP LLM Top 10 2025 (LLM01 mitigations: least privilege, segregate external content); owner's Agentic module 4 (topic only)"
  },
  {
   "claim": "30 days, §2, §4, top 20 / top 5",
   "src": "Illustrative TixRush policy, labeled 'example'"
  }
 ],
 "a11": [
  {
   "claim": "Photon: p99 latency for retrieval and ranking fell from ≈ 800 ms to ≈ 65 ms (excludes later stages); self-reported",
   "src": "Perplexity, 'Photon' (24 Sep 2026)"
  },
  {
   "claim": "Inverted index with posting lists; index building runs separately from serving; full web index builds in a single-digit number of hours",
   "src": "Perplexity, 'Photon' (24 Sep 2026)"
  },
  {
   "claim": "Each shard runs retrieval, initial ranking and second-stage ranking; a broker merges candidates and fetches key document fields",
   "src": "Perplexity, 'Photon' (24 Sep 2026)"
  },
  {
   "claim": "Answers are generated from retrieved passages with numbered citations",
   "src": "Perplexity product behavior (public); A10 pattern"
  },
  {
   "claim": "Example question, queries and sites",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a12": [
  {
   "claim": "Apps send tool definitions (name, description, JSON-schema inputs); the model returns a structured tool call; the app executes it and returns the result",
   "src": "OpenAI 'Function calling' guide; Anthropic 'Tool use' docs"
  },
  {
   "claim": "Language models can make arithmetic errors because they generate digits as tokens; tool use addresses this",
   "src": "Schick et al., 'Toolformer: Language Models Can Teach Themselves to Use Tools' (2023), arXiv:2302.04761",
   "url": "https://arxiv.org/abs/2302.04761"
  },
  {
   "claim": "Validate tool inputs; require human approval for high-risk actions; least privilege",
   "src": "OWASP LLM Top 10 2025, LLM01 and LLM06 (Excessive Agency) mitigations"
  },
  {
   "claim": "Prices, totals, tool names, rows",
   "src": "Illustrative, labeled 'example' (TixRush is fictional)"
  }
 ],
 "a13": [
  {
   "claim": "ReAct interleaves reasoning traces and actions (tool calls) with observations",
   "src": "Yao et al., 'ReAct: Synergizing Reasoning and Acting in Language Models' (2022), arXiv:2210.03629",
   "url": "https://arxiv.org/abs/2210.03629"
  },
  {
   "claim": "Agents typically use about 4× more tokens than chat interactions",
   "src": "Anthropic Engineering, 'How we built our multi-agent research system' (13 Jun 2025)"
  },
  {
   "claim": "Workflows (predefined paths) vs agents (model-directed); use the simplest solution that works",
   "src": "Anthropic, 'Building effective agents' (19 Dec 2024)"
  },
  {
   "claim": "Require human approval for high-impact actions",
   "src": "OWASP LLM Top 10 2025, LLM06 Excessive Agency"
  },
  {
   "claim": "Seat codes, $10, step counts",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a14": [
  {
   "claim": "Models are stateless between API calls; memory is application state",
   "src": "OpenAI and Anthropic API docs (each request carries its own messages)"
  },
  {
   "claim": "Some assistants offer a user-visible memory feature that can be switched off and edited",
   "src": "OpenAI Help Center, 'Memory FAQ'"
  },
  {
   "claim": "Durable execution / checkpointing lets long tasks resume after failure; idempotent steps avoid double effects",
   "src": "LangGraph persistence/checkpointer docs; Season 1 E24 (queues, idempotency)"
  },
  {
   "claim": "Seat codes, summaries, facts",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a15": [
  {
   "claim": "MCP open-sourced by Anthropic in November 2024; Agentic AI Foundation formed under the Linux Foundation (9 Dec 2025) with MCP as a founding project",
   "src": "Linux Foundation press release (9 Dec 2025); Anthropic, 'Donating the Model Context Protocol…'"
  },
  {
   "claim": "More than 10,000 published MCP servers (Dec 2025)",
   "src": "Linux Foundation press release (9 Dec 2025)"
  },
  {
   "claim": "Adopted by platforms including Claude, Cursor, Microsoft Copilot, Gemini, VS Code and ChatGPT",
   "src": "Linux Foundation press release (9 Dec 2025)"
  },
  {
   "claim": "Hosts, clients and servers; servers expose tools, resources and prompts",
   "src": "MCP specification, 'Architecture' and 'Server features' (modelcontextprotocol.io/specification)",
   "url": "https://modelcontextprotocol.io/specification"
  },
  {
   "claim": "10 apps × 10 tools = 100 vs 10 + 10 = 20",
   "src": "Illustrative arithmetic, labeled 'example'"
  }
 ],
 "a16": [
  {
   "claim": "A multi-agent system (Claude Opus 4 lead, Sonnet 4 subagents) outperformed single-agent Claude Opus 4 by 90.2% on Anthropic's internal research eval",
   "src": "Anthropic Engineering, 'How we built our multi-agent research system' (13 Jun 2025)"
  },
  {
   "claim": "Multi-agent systems use about 15× more tokens than chats (agents ≈ 4×)",
   "src": "Same source"
  },
  {
   "claim": "Multi-agent works best for breadth-first tasks with independent directions; less suited to tasks with many dependencies such as most coding",
   "src": "Same source"
  },
  {
   "claim": "Group size, budget, hotels",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a17": [
  {
   "claim": "Tasks can start from github.com/copilot, the Copilot panel in a file, issue or PR, the dashboard, or the repository's Agents tab",
   "src": "GitHub Docs, 'Overview of Copilot coding agent' (fetched 27 Nov 2026)"
  },
  {
   "claim": "Runs in a cloud sandbox, a GitHub Actions-based environment, or a remote custom environment, not your local IDE",
   "src": "Same source"
  },
  {
   "claim": "Cloud sandboxes honor repository and organization firewall allowlists",
   "src": "Same source"
  },
  {
   "claim": "Works on one branch at a time and opens one pull request per task; rulesets/branch protection can prevent it creating or updating PRs unless granted a bypass",
   "src": "Same source"
  },
  {
   "claim": "Session logs show the work and tools used; logs don't replace your own review and testing",
   "src": "Same source"
  },
  {
   "claim": "GitHub Actions-based sessions have a 59-minute maximum execution time; without write access a session is read-only; admins can disable Copilot for specific repositories",
   "src": "Same source"
  },
  {
   "claim": "Issue text, file names, test counts",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a18": [
  {
   "claim": "Prompt injection is LLM01:2025 in the OWASP Top 10 for LLM Applications; direct and indirect; no foolproof prevention known",
   "src": "OWASP GenAI Security Project, 'LLM01:2025 Prompt Injection' (genai.owasp.org/llmrisk/llm01-prompt-injection/)",
   "url": "https://genai.owasp.org/llmrisk/llm01-prompt-injection/"
  },
  {
   "claim": "Mitigations: constrain behavior, validate outputs, filtering, least privilege with tool access in code, human approval for high-risk actions, segregate untrusted content, adversarial testing",
   "src": "Same source"
  },
  {
   "claim": "EchoLeak (CVE-2025-32711, CVSS 9.3) in Microsoft 365 Copilot, found by Aim Security: a hidden-prompt email retrieved into context enabled zero-click data exfiltration; patched June 2025; no evidence of malicious exploitation",
   "src": "The Hacker News, 'Zero-Click AI Vulnerability Exposes Microsoft 365 Copilot Data' (12 Jun 2025)"
  },
  {
   "claim": "The partner page, hidden text, the upgrade tool",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a19": [
  {
   "claim": "Strong LLM judges (GPT-4) agree with human preferences over 80% of the time, similar to human–human agreement; biases include position, verbosity and self-enhancement",
   "src": "Zheng et al., 'Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena' (2023), arXiv:2306.05685",
   "url": "https://arxiv.org/abs/2306.05685"
  },
  {
   "claim": "Evaluate retrieval separately from generation (recall@k etc.)",
   "src": "Anthropic 'Introducing Contextual Retrieval' (2024) uses recall@20; standard RAG evaluation practice"
  },
  {
   "claim": "200 questions, 96% → 71%, prompt lines",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a20": [
  {
   "claim": "OpenTelemetry defines semantic conventions for generative AI / LLM spans and metrics",
   "src": "OpenTelemetry docs, 'Semantic conventions for generative AI systems' (opentelemetry.io/docs/specs/semconv/gen-ai/); status may still be 'development' — check",
   "url": "https://opentelemetry.io/docs/specs/semconv/gen-ai/"
  },
  {
   "claim": "Traces consist of spans with timing and attributes",
   "src": "OpenTelemetry docs, 'Traces' concepts"
  },
  {
   "claim": "Personal data in logs must be minimized and retained only as needed",
   "src": "GDPR Art. 5 (data minimization, storage limitation) as a general principle; owner's Agentic module 5 (topic only)"
  },
  {
   "claim": "Prices, timings, token counts, scores",
   "src": "Illustrative, labeled 'example'"
  }
 ],
 "a21": [
  {
   "claim": "The chatbot said bereavement fares could be claimed by submitting a form within 90 days of ticket issuance",
   "src": "ABA Business Law Today, 'BC Tribunal Confirms Companies Remain Liable for Information Provided by AI Chatbot' (Feb 2024); Moffatt v. Air Canada (CRT, 2024)"
  },
  {
   "claim": "The linked 'Bereavement travel' page said the policy does not cover requests after travel is complete",
   "src": "Same sources"
  },
  {
   "claim": "Air Canada argued the chatbot was a separate entity responsible for its own actions; the tribunal rejected this",
   "src": "Same sources"
  },
  {
   "claim": "Decided 14 Feb 2024; negligent misrepresentation; about CA$650 plus pre-judgment interest and fees; customers needn't cross-check other parts of the site",
   "src": "Same sources"
  },
  {
   "claim": "Late 2022, after his grandmother's death",
   "src": "Reporting on the case (CBC, CTV, Feb 2024) — confirm against the decision text in the script week"
  }
 ],
 "a22": [
  {
   "claim": "Cache reads cost 0.1× the base input price (standard models); some newer models cheaper; 5-minute default lifetime",
   "src": "Anthropic docs, 'Prompt caching' (platform.claude.com/docs/en/build-with-claude/prompt-caching), checked 28 Nov 2026",
   "url": "https://platform.claude.com/docs/en/build-with-claude/prompt-caching"
  },
  {
   "claim": "Batch API: 50% cost discount vs synchronous APIs; completion window 24 h",
   "src": "OpenAI, 'Batch API' guide (developers.openai.com/api/docs/guides/batch), checked 28 Nov 2026",
   "url": "https://developers.openai.com/api/docs/guides/batch"
  },
  {
   "claim": "Cache the stable answer; never cache live data (stale data risk)",
   "src": "Season 1 E02 (cache invalidation, TTL)"
  },
  {
   "claim": "400,000 questions, 2,000 / 200 tokens, $1 / $5 per 1M tokens, ≈ $1,200, savings percentages",
   "src": "Illustrative arithmetic, labeled 'example' (not real prices)"
  }
 ],
 "a23": [
  {
   "claim": "GPT-3 has 175 billion parameters; at 2 bytes each (16-bit) that's ≈ 350 GB",
   "src": "Brown et al. (2020), arXiv:2005.14165; arithmetic 175e9 × 2 B",
   "url": "https://arxiv.org/abs/2005.14165"
  },
  {
   "claim": "PagedAttention/vLLM: near-zero KV-cache waste; 2–4× throughput vs FasterTransformer and Orca at similar latency",
   "src": "Kwon et al. (2023), arXiv:2309.06180",
   "url": "https://arxiv.org/abs/2309.06180"
  },
  {
   "claim": "LoRA reduces trainable parameters by ≈ 10,000× (and GPU memory by ≈ 3×) for GPT-3 175B",
   "src": "Hu et al., 'LoRA: Low-Rank Adaptation of Large Language Models' (2021), arXiv:2106.09685",
   "url": "https://arxiv.org/abs/2106.09685"
  },
  {
   "claim": "4-bit vs 16-bit storage ≈ 4× smaller",
   "src": "Arithmetic (16 / 4); quality impact varies by model and method — measure"
  },
  {
   "claim": "GPUs run thousands of parallel arithmetic operations",
   "src": "General hardware fact (NVIDIA CUDA docs)"
  }
 ],
 "a24": [
  {
   "claim": "400,000 questions in 10 minutes ≈ 667/s; × 2,000 input tokens ≈ 1.3 M tokens/s; × 200 output ≈ 130 k tokens/s",
   "src": "Our arithmetic, labeled 'estimate'"
  },
  {
   "claim": "Targets: TTFT < 1 s, ≥ 99% on policy evals, < 0.5¢ per question",
   "src": "Design targets (not measurements), labeled 'target'"
  },
  {
   "claim": "'Under the target in this estimate'",
   "src": "Our estimate using A22's example prices and assumed cache/routing shares; show the assumptions on screen"
  },
  {
   "claim": "Each technique and its source",
   "src": "See that episode's runbook §2a (A04, A07–A10, A12–A14, A18–A20, A22–A23; Season 1 E02, E04, E12, E24)"
  }
 ]
};
