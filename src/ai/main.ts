/** One entry for every AI episode page: ai/aNN/index.html sets data-ep="aNN" and this loads src/ai/pages/aNN.ts. */
const pages = import.meta.glob<{ default: () => void }>("./pages/a*.ts");
const id = document.getElementById("app")!.dataset.ep!;
const load = pages[`./pages/${id}.ts`];
if (load) load().then((m) => m.default());
else document.getElementById("app")!.textContent = "This lab isn't ready yet.";
