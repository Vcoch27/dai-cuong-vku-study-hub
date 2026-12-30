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

function toggleSaved(group) {
  if (saved.has(group.id)) saved.delete(group.id)
  else saved.add(group.id)
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]))
    notice.textContent = ''
  } catch {
    notice.textContent = 'Trình duyệt chặn lưu. Thay đổi chỉ có hiệu lực đến khi tải lại trang.'
  }
}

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
    toggleSaved(group)
    if (savedOnly) {
      const next = wrapper.nextElementSibling || wrapper.previousElementSibling
      const nextId = next?.dataset.id
      render()
      const target = results.querySelector('[data-id="' + nextId + '"] > button') || savedFilter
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
  const sources = addAnswer(row, group)
  const start = add(sources, 'button', 'Ôn từ thẻ này')
  start.onclick = () => startDeck(group)
  row.ontoggle = () => {
    if (!row.isConnected) return
    if (row.open) expanded.add(group.id)
    else expanded.delete(group.id)
    updateExpand()
  }
}

function addAnswer(row, group) {
  const list = add(row, 'ol')
  for (const item of group.items) add(list, 'li', item)
  const sources = add(row, 'footer')
  for (const ref of group.refs) {
    const link = add(sources, 'a', ref === 'doc' ? 'Google Docs ↗' : 'Slide ' + ref + ' ↗')
    link.href = ref === 'doc' ? doc : '/cnxh/slide-' + ref + '.webp'
    link.target = '_blank'
    link.rel = 'noopener'
  }
  return sources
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
  visible = []
  chapters.forEach((name, i) => {
    const n = i + 1
    if (chapter && n !== chapter) return
    const matches = groups.filter(g => {
      if (g.chapter !== n || (savedOnly && !saved.has(g.id))) return false
      const text = clean([g.title, ...g.items].join(' '))
      return terms.every(t => /^\d+$/.test(t) ? g.items.length === Number(t) || text.split(/\D+/).includes(t) : text.includes(t))
    })
    if (!matches.length) return
    visible.push(...matches)
    const section = add(results, 'section')
    add(section, 'small', 'Chương ' + n)
    add(section, 'h2', name)
    if (reminders[n] && !hide.checked) add(section, 'aside', reminders[n])
    matches.forEach(group => addGroup(section, group))
  })
  const total = visible.length
  cards.disabled = !total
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

const cards = document.querySelector('#cards')
const deck = document.querySelector('#deck')
const face = deck.querySelector('#face')
const answer = deck.querySelector('#answer')
const hint = deck.querySelector('#hint')
const mark = deck.querySelector('#mark')
const flip = deck.querySelector('#flip')
const prev = deck.querySelector('#prev')
const next = deck.querySelector('#next')
const shuffle = deck.querySelector('#shuffle')
let visible = []
let round = []
let shuffled = false
let index = 0
let changed = false

function startDeck(group) {
  round = visible.slice()
  shuffled = false
  shuffle.disabled = round.length < 2
  index = round.indexOf(group)
  showCard()
  deck.showModal()
}

function shuffleRound() {
  if (round.length < 2) return
  const current = round[index]
  for (let i = round.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[round[i], round[j]] = [round[j], round[i]]
  }
  // Avoid showing the same prompt immediately after starting a new round.
  if (round[0] === current) {
    const j = 1 + Math.floor(Math.random() * (round.length - 1))
    ;[round[0], round[j]] = [round[j], round[0]]
  }
  shuffled = true
  index = 0
  showCard()
}

function updateMark() {
  const active = saved.has(round[index].id)
  mark.textContent = active ? '★ Đã lưu' : '☆ Lưu'
  mark.setAttribute('aria-pressed', active)
}

function showCard() {
  const group = round[index]
  deck.querySelector('#position').textContent = 'Ch. ' + group.chapter + ' · ' + (index + 1) + '/' + round.length + (shuffled ? ' · Đã trộn' : '')
  deck.querySelector('#prompt').textContent = group.title
  answer.replaceChildren()
  add(answer, 'strong', String(group.items.length))
  addAnswer(answer, group)
  prev.disabled = index === 0
  next.textContent = index === round.length - 1 ? 'Ôn lại' : 'Tiếp →'
  updateMark()
  showAnswer(false)
}

function showAnswer(open) {
  answer.hidden = !open
  hint.hidden = open
  flip.textContent = open ? 'Ẩn đáp án' : 'Lật thẻ'
  face.scrollTop = 0
}

cards.onclick = () => startDeck(visible[0])
flip.onclick = () => showAnswer(answer.hidden)
face.onclick = e => { if (!e.target.closest('a') && !window.getSelection().toString()) flip.click() }
prev.onclick = () => { index--; showCard() }
shuffle.onclick = shuffleRound
next.onclick = () => {
  if (shuffled && index === round.length - 1) return shuffleRound()
  index = (index + 1) % round.length
  showCard()
}
mark.onclick = () => {
  toggleSaved(round[index])
  changed = true
  updateMark()
}
deck.querySelector('#close').onclick = () => deck.close()
deck.onclose = () => {
  if (changed) render()
  changed = false
}
deck.onkeydown = e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const action = e.key === 'ArrowLeft' ? prev : e.key === 'ArrowRight' ? next : e.key === ' ' ? flip : null
  if (action) {
    e.preventDefault()
    if (!e.repeat) action.click()
  }
}
render()
const cardId = Number(new URLSearchParams(location.search).get('card'))
const initialCard = visible.find(group => group.id === cardId)
if (initialCard) startDeck(initialCard)
