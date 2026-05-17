<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { articlesApi, tagsApi, uploadApi } from '../api'
import type { Tag } from '../types'

const route = useRoute()
const router = useRouter()
const isEdit = ref(false)
const articleId = ref<number | null>(null)

const title = ref('')
const content = ref('')
const tags = ref<string[]>([])
const isDraft = ref(false)
const availableTags = ref<Tag[]>([])
const saving = ref(false)
const loading = ref(!!route.params.id)
const uploading = ref(false)

const editor = useEditor({
  content: '',
  extensions: [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Image.configure({
      inline: false,
    }),
  ],
  editorProps: {
    attributes: {
      class: 'tiptap-editor',
    },
  },
})

onMounted(async () => {
  try {
    availableTags.value = await tagsApi.list()
  } catch (_) { /* ignore */ }

  if (route.params.id) {
    isEdit.value = true
    articleId.value = Number(route.params.id)
    try {
      const article = await articlesApi.get(articleId.value)
      title.value = article.title
      content.value = article.content
      tags.value = article.tags.map(t => t.name)
      isDraft.value = article.isDraft
      editor.value?.commands.setContent(article.content)
    } catch (e: any) {
      ElMessage.error('加载文章失败')
      router.push('/')
    } finally {
      loading.value = false
    }
  }
})

onBeforeUnmount(() => {
  editor.value?.destroy()
})

async function save() {
  if (!title.value.trim()) {
    ElMessage.warning('请输入文章标题')
    return
  }

  saving.value = true
  const payload = {
    title: title.value,
    content: editor.value?.getHTML() || '',
    tags: tags.value,
    isDraft: isDraft.value,
  }

  try {
    if (isEdit.value && articleId.value) {
      await articlesApi.update(articleId.value, payload)
      ElMessage.success('文章已更新')
      router.push(`/article/${articleId.value}`)
    } else {
      const article = await articlesApi.create(payload)
      ElMessage.success('文章已发布')
      router.push(`/article/${article.id}`)
    }
  } catch (e: any) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

function addImage() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return

    uploading.value = true
    try {
      const result = await uploadApi.image(file)
      editor.value?.chain().focus().setImage({ src: result.url }).run()
      ElMessage.success('图片已上传')
    } catch {
      ElMessage.error('图片上传失败，请确认已登录')
    } finally {
      uploading.value = false
    }
  }
  input.click()
}

function discard() {
  router.push('/')
}

// expose ElMessage for template usage
import { ElMessage } from 'element-plus'
</script>

<template>
  <div class="editor-page">
    <div v-if="loading" class="editor-loading">
      <div class="skeleton-block w-60 h-10"></div>
      <div class="skeleton-block w-100 h-80"></div>
    </div>

    <template v-else>
      <!-- Toolbar -->
      <div class="editor-toolbar">
        <div class="toolbar-left">
          <input
            v-model="title"
            class="title-input"
            placeholder="输入文章标题..."
            type="text"
          />
        </div>
        <div class="toolbar-right">
          <el-switch
            v-model="isDraft"
            active-text="草稿"
            inactive-text="发布"
            class="draft-switch"
          />
          <el-button @click="discard">取消</el-button>
          <el-button type="primary" :loading="saving" @click="save">
            {{ isEdit ? '更新' : '发布' }}
          </el-button>
        </div>
      </div>

      <!-- Meta Bar -->
      <div class="meta-bar">
        <div class="meta-item">
          <label>标签</label>
          <el-select
            v-model="tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="选择或创建标签"
            class="tag-select"
          >
            <el-option
              v-for="tag in availableTags"
              :key="tag.id"
              :label="tag.name"
              :value="tag.name"
            />
          </el-select>
        </div>
      </div>

      <!-- Editor -->
      <div class="editor-main" @click="editor?.chain().focus().run()">
        <div v-if="editor" class="format-bar">
          <button
            class="format-btn"
            :class="{ active: editor.isActive('bold') }"
            title="加粗"
            @click="editor.chain().focus().toggleBold().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z"/></svg>
          </button>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('italic') }"
            title="斜体"
            @click="editor.chain().focus().toggleItalic().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z"/></svg>
          </button>
          <span class="format-sep"></span>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('heading', { level: 1 }) }"
            title="标题1"
            @click="editor.chain().focus().toggleHeading({ level: 1 }).run()"
          >H1</button>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('heading', { level: 2 }) }"
            title="标题2"
            @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
          >H2</button>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('heading', { level: 3 }) }"
            title="标题3"
            @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
          >H3</button>
          <span class="format-sep"></span>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('blockquote') }"
            title="引用"
            @click="editor.chain().focus().toggleBlockquote().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/></svg>
          </button>
          <button
            class="format-btn"
            :class="{ active: editor.isActive('codeBlock') }"
            title="代码块"
            @click="editor.chain().focus().toggleCodeBlock().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          </button>
          <span class="format-sep"></span>
          <button class="format-btn" :class="{ loading: uploading }" title="插入图片" :disabled="uploading" @click="addImage">
            <svg v-if="!uploading" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span v-else class="spin-icon">⟳</span>
          </button>
          <span class="format-sep"></span>
          <button
            class="format-btn"
            title="撤销"
            @click="editor.chain().focus().undo().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          </button>
          <button
            class="format-btn"
            title="重做"
            @click="editor.chain().focus().redo().run()"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>

        <editor-content :editor="editor" class="editor-content" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.editor-page {
  animation: fadeUp 0.4s ease-out;
  max-width: 1000px;
  margin: 0 auto;
}

/* Loading */
.editor-loading {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 40px 0;
}

.skeleton-block {
  border-radius: 8px;
  background: linear-gradient(90deg, var(--skeleton-start) 25%, var(--skeleton-end) 50%, var(--skeleton-start) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-block.w-60 { width: 60%; }
.skeleton-block.w-100 { width: 100%; }
.skeleton-block.h-10 { height: 40px; }
.skeleton-block.h-80 { height: 400px; }

/* Toolbar */
.editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 24px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px 12px 0 0;
  flex-wrap: wrap;
}

.toolbar-left {
  flex: 1;
  min-width: 200px;
}

.title-input {
  width: 100%;
  border: none;
  outline: none;
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  background: transparent;
  font-family: inherit;
  letter-spacing: -0.3px;
}

.title-input::placeholder {
  color: var(--text-tertiary);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.draft-switch {
  --el-switch-on-color: #f59e0b;
  --el-switch-off-color: var(--accent);
}

/* Meta Bar */
.meta-bar {
  padding: 12px 24px;
  background: var(--card-bg);
  border-left: 1px solid var(--border-color);
  border-right: 1px solid var(--border-color);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.meta-item label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  white-space: nowrap;
}

.tag-select {
  flex: 1;
}

/* Editor Main */
.editor-main {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 0 0 12px 12px;
  border-top: none;
}

.format-bar {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border-color);
  background: var(--hover-bg);
  flex-wrap: wrap;
}

.format-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}

.format-btn:hover {
  background: var(--border-color);
  color: var(--text-primary);
}

.format-btn.loading {
  opacity: 0.6;
  cursor: not-allowed;
}

.spin-icon {
  display: inline-block;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.format-btn.active {
  background: var(--accent-bg);
  color: var(--accent);
}

.format-sep {
  width: 1px;
  height: 20px;
  background: var(--border-color);
  margin: 0 4px;
}

.editor-content {
  padding: 24px;
  min-height: 500px;
  outline: none;
}

.editor-content:deep(.tiptap-editor) {
  outline: none;
  min-height: 500px;
  font-size: 16px;
  line-height: 1.8;
  color: var(--text-primary);
}

.editor-content:deep(.tiptap-editor p) {
  margin-bottom: 12px;
}

.editor-content:deep(.tiptap-editor h1) {
  font-size: 28px;
  font-weight: 700;
  margin: 24px 0 12px;
}

.editor-content:deep(.tiptap-editor h2) {
  font-size: 22px;
  font-weight: 600;
  margin: 20px 0 10px;
}

.editor-content:deep(.tiptap-editor h3) {
  font-size: 18px;
  font-weight: 600;
  margin: 16px 0 8px;
}

.editor-content:deep(.tiptap-editor blockquote) {
  border-left: 3px solid var(--accent);
  padding-left: 16px;
  margin: 16px 0;
  color: var(--text-secondary);
  font-style: italic;
}

.editor-content:deep(.tiptap-editor pre) {
  background: #1e1e2e;
  color: #cdd6f4;
  border-radius: 8px;
  padding: 16px;
  overflow-x: auto;
  margin: 16px 0;
  font-size: 14px;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
}

.editor-content:deep(.tiptap-editor code) {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 14px;
  background: var(--hover-bg);
  padding: 2px 6px;
  border-radius: 4px;
}

.editor-content:deep(.tiptap-editor img) {
  max-width: 100%;
  border-radius: 8px;
  margin: 16px 0;
}

.editor-content:deep(.tiptap-editor p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  color: var(--text-tertiary);
  pointer-events: none;
  float: left;
  height: 0;
}

/* Animations */
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
