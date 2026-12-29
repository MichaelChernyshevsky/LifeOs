import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, FileText, Folder, FolderPlus, Plus, Search, Trash2, PanelLeftClose, PanelLeftOpen, GripVertical } from "lucide-react";
import { getPages, savePage, deletePage, movePage, type NotionPage as PageRecord, type NotionBlock, type NotionBlockType } from "../data";
import "./notion.css";

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const isFolder = (node: PageRecord) => node.kind === "folder";
const createTextBlock = (text = "", type: NotionBlockType = "text"): NotionBlock => ({ id: uid(), type, text, checked: false });
function blocksFor(node: PageRecord): NotionBlock[] {
  if (Array.isArray(node.blocks) && node.blocks.length) return node.blocks;
  return (node.content || "").split("\n").map(line => createTextBlock(line));
}

export default function NotionPage() {
  const [nodes, setNodes] = useState<PageRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<NotionBlock[]>([createTextBlock()]);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [moveTarget, setMoveTarget] = useState("");
  const [notice, setNotice] = useState("");
  const [treeVisible, setTreeVisible] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const blockInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const refresh = async () => setNodes(await getPages());
  useEffect(() => {
    void refresh();
    const update = () => void refresh();
    window.addEventListener("lifeos:notion-updated", update);
    return () => window.removeEventListener("lifeos:notion-updated", update);
  }, []);

  const active = nodes.find(node => node.id === selected) || null;
  const folders = useMemo(() => nodes.filter(isFolder), [nodes]);
  const childrenOf = (parentId: string | null) => nodes.filter(node => node.parentId === parentId).sort((a, b) => a.position - b.position || a.createdAt - b.createdAt);
  const depthOf = (node: PageRecord) => {
    let depth = 0; let parent = node.parentId;
    while (parent) { const found = nodes.find(item => item.id === parent); if (!found) break; depth++; parent = found.parentId; }
    return depth;
  };

  async function createNode(kind: "page" | "folder") {
    const parentId = active ? (isFolder(active) ? active.id : active.parentId) : null;
    const now = Date.now();
    const node: PageRecord = { id: uid(), parentId, title: kind === "folder" ? "Новая папка" : "Новая страница", icon: kind === "folder" ? "📁" : "📄", content: "", blocks: [createTextBlock()], position: childrenOf(parentId).length, createdAt: now, updatedAt: now, favorite: false, kind };
    await savePage(node);
    if (parentId && !expanded.includes(parentId)) setExpanded(current => [...current, parentId]);
    await refresh(); setSelected(node.id); setTitle(node.title); setBlocks(node.blocks || [createTextBlock()]);
    if (kind === "folder") setExpanded(current => [...current, node.id]);
  }
  async function save() {
    if (!active || isFolder(active)) return;
    const normalized = blocks.length ? blocks : [createTextBlock()];
    await savePage({ ...active, title: title.trim() || "Без названия", blocks: normalized, content: normalized.map(block => block.text).join("\n"), updatedAt: Date.now() });
    await refresh(); setNotice("Сохранено"); window.setTimeout(() => setNotice(""), 1400);
  }
  async function remove() {
    if (!active) return;
    const label = isFolder(active) ? "папку и всё её содержимое" : "страницу";
    if (!window.confirm(`Удалить ${label} «${active.title}»?`)) return;
    await deletePage(active.id); setSelected(null); await refresh();
  }
  async function changeParent(parentId: string) {
    if (!active) return;
    try { await movePage(active.id, parentId === "__root__" ? null : parentId || null); await refresh(); setMoveTarget(""); setNotice("Перемещено"); window.setTimeout(() => setNotice(""), 1400); }
    catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось переместить элемент."); }
  }
  function selectNode(node: PageRecord) {
    setSelected(node.id); setTitle(node.title); setBlocks(blocksFor(node));
    if (isFolder(node) && !expanded.includes(node.id)) setExpanded(current => [...current, node.id]);
  }
  function toggleFolder(id: string) { setExpanded(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]); }
  async function dropOn(targetId: string | null, event: DragEvent, intoFolder = false) {
    event.preventDefault(); event.stopPropagation();
    if (!draggedId || draggedId === targetId) return;
    const target = targetId ? nodes.find(node => node.id === targetId) : null;
    const parentId = intoFolder && target && isFolder(target) ? target.id : target ? target.parentId : null;
    try {
      await movePage(draggedId, parentId);
      if (intoFolder && target) setExpanded(current => current.includes(target.id) ? current : [...current, target.id]);
      await refresh();
    } catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось переместить элемент."); }
    setDraggedId(null);
  }
  function addBlockAfter(index: number, type: NotionBlockType, text = "") {
    const next = [...blocks]; const block = createTextBlock(text, type); next.splice(index + 1, 0, block); setBlocks(next);
    window.setTimeout(() => blockInputs.current[block.id]?.focus(), 0);
  }
  function updateBlock(id: string, patch: Partial<NotionBlock>) { setBlocks(current => current.map(block => block.id === id ? { ...block, ...patch } : block)); }
  function handleBlockKeyDown(event: KeyboardEvent<HTMLInputElement>, block: NotionBlock, index: number) {
    const input = event.currentTarget;
    if (event.key === "Enter") {
      event.preventDefault(); const cursor = input.selectionStart ?? block.text.length;
      const left = block.text.slice(0, cursor); const right = block.text.slice(cursor);
      updateBlock(block.id, { text: left }); addBlockAfter(index, block.type, right); return;
    }
    if ((event.key === "Backspace" || event.key === "Delete") && input.selectionStart === 0 && input.selectionEnd === 0 && block.text.length === 0) {
      event.preventDefault();
      if (block.type !== "text") updateBlock(block.id, { type: "text", checked: false });
      else if (blocks.length > 1) { const previous = blocks[index - 1]; setBlocks(current => current.filter(item => item.id !== block.id)); window.setTimeout(() => blockInputs.current[previous.id]?.focus(), 0); }
    }
  }

  function renderTree(parentId: string | null, depth = 0): ReactNode {
    return childrenOf(parentId).map(node => <div key={node.id} className={`notion-tree-node ${draggedId === node.id ? "is-dragging" : ""}`} onDragOver={event => event.preventDefault()} onDrop={event => void dropOn(node.id, event, isFolder(node))}>
      <button draggable className={`notion-tree-item ${selected === node.id ? "active" : ""} ${isFolder(node) ? "is-folder" : ""}`} style={{ paddingLeft: 12 + depth * 17 }} onDragStart={event => { setDraggedId(node.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedId(null)} onClick={() => selectNode(node)}>
        <span className="notion-tree-chevron" onClick={event => { if (isFolder(node)) { event.stopPropagation(); toggleFolder(node.id); } }}>{isFolder(node) ? (expanded.includes(node.id) ? <ChevronDown size={14}/> : <ChevronRight size={14}/>) : <FileText size={14}/>}</span>
        <span className="notion-tree-icon">{node.icon}</span><span className="notion-tree-label">{node.title}</span><GripVertical className="notion-drag-handle" size={13}/>
      </button>
      {isFolder(node) && expanded.includes(node.id) && renderTree(node.id, depth + 1)}
    </div>);
  }

  const searchResults = query.trim() ? nodes.filter(node => node.title.toLowerCase().includes(query.toLowerCase()) || node.content.toLowerCase().includes(query.toLowerCase())) : [];
  return <div className={`notion-page ${treeVisible ? "" : "notion-tree-hidden"}`}>
    {treeVisible && <aside className="notion-tree">
      <div className="notion-brand">▤ Notion</div>
      <label className="notion-search"><Search size={15}/><input placeholder="Поиск страниц и папок…" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <div className="notion-create-actions"><button className="notion-new" onClick={() => void createNode("page")}><Plus size={15}/> Страница</button><button className="notion-new-folder" onClick={() => void createNode("folder")} title="Создать папку"><FolderPlus size={16}/></button></div>
      <div className="notion-tree-list" onDragOver={event => event.preventDefault()} onDrop={event => void dropOn(null, event)}>
        <div className="notion-drop-root" onDragOver={event => event.preventDefault()} onDrop={event => void dropOn(null, event)}>Перетащите сюда, чтобы вынести на верхний уровень</div>
        {query.trim() ? searchResults.map(node => <button key={node.id} className={`notion-tree-item ${selected === node.id ? "active" : ""}`} style={{ paddingLeft: 12 + depthOf(node) * 17 }} onClick={() => selectNode(node)}>{isFolder(node) ? <Folder size={14}/> : <FileText size={14}/>}<span className="notion-tree-label">{node.title}</span></button>) : renderTree(null)}
      </div>
      <div className="notion-tree-footer"><span>{nodes.filter(node => !isFolder(node)).length} страниц</span><span>{folders.length} папок</span></div>
    </aside>}
    <main className="notion-editor">
      <button className="notion-tree-toggle" onClick={() => setTreeVisible(value => !value)} title={treeVisible ? "Скрыть боковое меню" : "Показать боковое меню"}>{treeVisible ? <PanelLeftClose size={17}/> : <PanelLeftOpen size={17}/>}</button>
      {active ? (isFolder(active) ? <div className="notion-folder-view">
        <div className="notion-folder-hero"><Folder size={34}/><input className="notion-folder-title" value={title || active.title} onChange={event => setTitle(event.target.value)}/><p>Папка · {childrenOf(active.id).length} элементов</p><button onClick={async () => { await savePage({ ...active, title: title.trim() || active.title, updatedAt: Date.now() }); await refresh(); setNotice("Сохранено"); window.setTimeout(() => setNotice(""), 1400); }}>Сохранить название</button></div>
        <div className="notion-folder-actions"><button onClick={() => void createNode("page")}><Plus size={15}/> Новая страница</button><button onClick={() => void createNode("folder")}><FolderPlus size={15}/> Новая папка</button><button onClick={remove}><Trash2 size={15}/> Удалить папку</button></div>
        <div className="notion-folder-contents">{childrenOf(active.id).map(node => <button key={node.id} draggable onDragStart={event => { setDraggedId(node.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDraggedId(null)} onDragOver={event => event.preventDefault()} onDrop={event => void dropOn(node.id, event, isFolder(node))} onClick={() => selectNode(node)}>{isFolder(node) ? <Folder size={17}/> : <FileText size={17}/>}<span>{node.title}</span><small>{isFolder(node) ? "Папка" : "Страница"}</small></button>)}</div>
      </div> : <>
        <div className="notion-actions"><label className="notion-move-control"><span>Переместить в</span><select value={moveTarget} onChange={event => void changeParent(event.target.value)}><option value="">Выберите папку…</option><option value="__root__">На верхний уровень</option>{folders.filter(folder => folder.id !== active.id).map(folder => <option key={folder.id} value={folder.id}>{"　".repeat(depthOf(folder))}{folder.title}</option>)}</select></label><button onClick={remove} title="Удалить страницу"><Trash2 size={15}/></button><button onClick={() => void save()}>Сохранить</button></div>
        <div className="notion-document"><div className="notion-emoji">{active.icon}</div><input className="notion-title" value={title} onChange={event => setTitle(event.target.value)}/>
          <div className="notion-block-editor">{blocks.map((block, index) => <div className={`notion-block notion-block-${block.type}`} key={block.id}>
            {block.type === "checkbox" ? <input className="notion-block-check" type="checkbox" checked={Boolean(block.checked)} onChange={event => updateBlock(block.id, { checked: event.target.checked })}/> : <span className="notion-block-marker">{block.type === "bullet" ? "•" : block.type === "dash" ? "–" : ""}</span>}
            <input ref={element => { blockInputs.current[block.id] = element; }} value={block.text} onChange={event => updateBlock(block.id, { text: event.target.value })} onKeyDown={event => handleBlockKeyDown(event, block, index)} placeholder={index === 0 ? "Начните писать…" : ""} />
            <select aria-label="Тип блока" value={block.type} onChange={event => updateBlock(block.id, { type: event.target.value as NotionBlockType, checked: false })}><option value="text">Текст</option><option value="checkbox">Чекбокс</option><option value="bullet">Точки</option><option value="dash">Тире</option></select>
          </div>)}</div>
          <button className="notion-add-block" onClick={() => addBlockAfter(blocks.length - 1, "text")}><Plus size={14}/> Добавить строку</button>
          <p className="notion-hint">Enter создаёт следующую строку того же типа. Backspace в начале пустой строки убирает маркер.</p>
        </div>
      </>) : <div className="notion-empty"><h1>Ваше пространство</h1><p>Создавайте страницы, заметки и вложенные папки.</p><div><button onClick={() => void createNode("page")}><Plus size={15}/> Создать страницу</button><button onClick={() => void createNode("folder")}><FolderPlus size={15}/> Создать папку</button></div></div>}
      {notice && <div className="notion-save-notice">{notice}</div>}
    </main>
  </div>;
}
