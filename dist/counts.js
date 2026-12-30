import { groups } from './counts-data.js'

const chapters = [
  'Nhập môn chủ nghĩa xã hội khoa học',
  'Sứ mệnh lịch sử của giai cấp công nhân',
  'Chủ nghĩa xã hội và thời kỳ quá độ',
  'Dân chủ và nhà nước xã hội chủ nghĩa',
  'Cơ cấu xã hội – giai cấp và liên minh',
  'Dân tộc và tôn giáo',
  'Gia đình trong thời kỳ quá độ'
]
const reminders = {
  2: 'Phân biệt quy luật chung gồm 2 yếu tố với trường hợp Việt Nam gồm 3 yếu tố. Điểm bổ sung là phong trào yêu nước.',
  3: 'Cương lĩnh 1991 có 6 đặc trưng và 7 phương hướng. Bản bổ sung, phát triển năm 2011 có 8 đặc trưng và 8 phương hướng. Đặc trưng mô tả xã hội cần xây dựng, phương hướng cho biết cần làm gì.',
  4: 'Chức năng nhà nước có 3 cách phân loại. Nhớ theo thứ tự phạm vi – lĩnh vực – tính chất là 2 – 3 – 2.',
  6: 'Ghi chú liệt kê 4 đặc trưng chung. Slide tính thêm nhà nước chung thành 5 đặc trưng của quốc gia – dân tộc. Nếu hỏi về tộc người, nhớ 3 đặc trưng.',
  7: 'Hôn nhân và huyết thống là 2 quan hệ nền tảng. Định nghĩa đầy đủ của gia đình còn nhắc đến quan hệ nuôi dưỡng.'
}
const doc = 'https://docs.google.com/document/d/1iKcT1_tLk5xTTdsBzRmLEv-KpymeBbIbQSkn5-98F-A/edit?tab=t.0'
const search = document.querySelector('#search')
const hide = document.querySelector('#hide')
const expand = document.querySelector('#expand')
const results = document.querySelector('#results')
const clean = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
let chapter = 0
const savedFilter = document.querySelector('#saved')
const notice = document.querySelector('#notice')
const storageKey = 'cnxh-counts-saved-v1'
let savedOnly = false
let saved = new Set()
try {
  const ids = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(ids)) saved = new Set(ids)
} catch {
  notice.textContent = 'Không đọc được danh sách đã lưu trên trình duyệt này.'
}

function updateSavedFilter() {
  savedFilter.textContent = '★ Đã lưu (' + saved.size + ')'
  savedFilter.setAttribute('aria-pressed', savedOnly)
}

savedFilter.onclick = () => {
  savedOnly = !savedOnly
  render()
}

function add(parent, tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  parent.append(node)
  return node
}

const filters = ['Tất cả', ...chapters].map((title, i) => {
  const button = add(document.querySelector('nav'), 'button', i ? 'Ch. ' + i : title)
  button.title = title
  button.onclick = () => { chapter = i; render() }
  return button
})

function addGroup(section, group) {
  const wrapper = add(section, 'div')
  wrapper.className = 'group'
  const row = add(wrapper, 'details')
  row.open = expanded.has(group.id)
  const star = add(wrapper, 'button')
  function updateStar() {
    const selected = saved.has(group.id)
    star.textContent = selected ? '★' : '☆'
    star.title = selected ? 'Bỏ lưu' : 'Lưu nhóm'
    star.setAttribute('aria-label', 'Lưu nhóm ' + group.title)
    star.setAttribute('aria-pressed', selected)
  }
  updateStar()
  star.onclick = () => {
    if (saved.has(group.id)) saved.delete(group.id)
    else saved.add(group.id)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]))
      notice.textContent = ''
    } catch {
      notice.textContent = 'Trình duyệt chặn lưu. Thay đổi chỉ có hiệu lực đến khi tải lại trang.'
    }
    if (savedOnly) {
      const next = wrapper.nextElementSibling || wrapper.previousElementSibling
      const nextId = next?.dataset.id
      render()
      const target = results.querySelector('[data-id="' + nextId + '"] button') || savedFilter
      target.focus({preventScroll:true})
    } else {
      updateStar()
      updateSavedFilter()
    }
  }
  wrapper.dataset.id = group.id
  const summary = add(row, 'summary')
  add(summary, 'b', String(group.items.length))
  add(summary, 'span', group.title)
  const list = add(row, 'ol')
  for (const item of group.items) add(list, 'li', item)
  const sources = add(row, 'footer')
  for (const ref of group.refs) {
    const link = add(sources, 'a', ref === 'doc' ? 'Google Docs ↗' : 'Slide ' + ref + ' ↗')
    link.href = ref === 'doc' ? doc : '/cnxh/slide-' + ref + '.webp'
    link.target = '_blank'
    link.rel = 'noopener'
  }
  row.ontoggle = () => {
    if (!row.isConnected) return
    if (row.open) expanded.add(group.id)
    else expanded.delete(group.id)
    updateExpand()
  }
}

const expanded = new Set()
function updateExpand() {
  expand.textContent = results.querySelector('details:not([open])') ? 'Mở tất cả' : 'Thu gọn'
}

function render() {
  updateSavedFilter()
  filters.forEach((button,i) => button.setAttribute('aria-pressed', i === chapter))
  const terms = clean(search.value.trim()).split(/\s+/)
  results.replaceChildren()
  let total = 0
  chapters.forEach((name, i) => {
    const n = i + 1
    if (chapter && n !== chapter) return
    const matches = groups.filter(g => {
      if (g.chapter !== n || (savedOnly && !saved.has(g.id))) return false
      const text = clean([g.title, ...g.items].join(' '))
      return terms.every(t => /^\d+$/.test(t) ? g.items.length === Number(t) || text.split(/\D+/).includes(t) : text.includes(t))
    })
    if (!matches.length) return
    total += matches.length
    const section = add(results, 'section')
    add(section, 'small', 'Chương ' + n)
    add(section, 'h2', name)
    if (reminders[n] && !hide.checked) add(section, 'aside', reminders[n])
    matches.forEach(group => addGroup(section, group))
  })
  if (!total) add(results, 'p', savedOnly && !saved.size
    ? 'Bạn chưa lưu nhóm nào. Tắt bộ lọc “Đã lưu”, rồi nhấn ☆ bên cạnh nhóm muốn ôn.'
    : 'Không có nhóm phù hợp. Thử đổi từ khóa hoặc bỏ bộ lọc.')
  document.querySelector('#total').textContent = total + ' nhóm'
  expand.disabled = !total
  updateExpand()
}

expand.onclick = () => {
  const open = !!results.querySelector('details:not([open])')
  results.querySelectorAll('details').forEach(row => { row.open = open })
}
hide.onchange = () => {
  expanded.clear()
  document.body.classList.toggle('hidden-counts', hide.checked)
  render()
}
search.oninput = render
render()
