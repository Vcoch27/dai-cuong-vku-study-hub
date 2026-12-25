"""Normalize the user transcript, including legacy font captions in the PDF."""
import re
from pathlib import Path

FIXES = {
    2: 'Tính tất yếu và vai trò lãnh đạo của Đảng Cộng sản Việt Nam\n\nNgày 3/2/1930 thành lập Đảng Cộng sản Việt Nam.\n“Đảng là đội tiên phong của vô sản giai cấp”.\nHồ Chí Minh toàn tập, tập 3, tr. 3.',
    5: 'Nam Đồng thư xã và chi bộ cộng sản đầu tiên\n\nNam Đồng thư xã là tiền thân của Việt Nam Quốc dân Đảng.\nChi bộ cộng sản đầu tiên được thành lập tại số 5D Hàm Long, Hà Nội, tháng 3/1929.\n\nĐính chính theo bia trong ảnh và Sở Văn hóa và Thể thao Hà Nội. Chú thích 1/1929 trên ảnh gốc bị nhầm.',
    8: 'Các tổ chức cộng sản năm 1929\n\nTừ Hội Việt Nam Cách mạng Thanh niên hình thành Đông Dương Cộng sản Đảng (6/1929) và An Nam Cộng sản Đảng (8/1929).\nTừ Tân Việt hình thành Đông Dương Cộng sản Liên đoàn (9/1929).',
    10: 'Những đảng viên trong ngày đầu kháng chiến\n\nẢnh tư liệu chân dung. Trang này không ghi đầy đủ tên từng nhân vật.',
    12: 'Quy luật chung và nét đặc thù ở Việt Nam\n\nQuy luật chung (cơ sở của luận điểm)\nChủ nghĩa Mác – Lênin kết hợp với phong trào công nhân.\n\nQuy luật đặc thù (nội dung của luận điểm)\nĐảng Cộng sản Việt Nam là sản phẩm của sự kết hợp chủ nghĩa Mác – Lênin với phong trào công nhân và phong trào yêu nước Việt Nam.',
    27: 'Chính quyền dân chủ cộng hòa\n\nSau khi đánh đuổi đế quốc Pháp, Nhật, nhân dân ta thành lập một chính phủ nhân dân của Việt Nam Dân chủ Cộng hòa.\nẢnh tư liệu về việc bỏ phiếu bầu đại biểu Quốc hội và các bản Hiến pháp.',
    31: 'Công bộc của dân\n\nHình ảnh cán bộ, chiến sĩ gần gũi với người dân, cùng lao động và phục vụ nhân dân.',
    33: 'Bối cảnh và kết quả Tổng tuyển cử\n\nNam Bộ chống Pháp gây hấn, Bắc Bộ chống quân Tưởng gây rối. Hơn 90% cử tri đi bầu. Hàng trăm cán bộ và đồng bào hy sinh khi làm nhiệm vụ bầu cử.\n\nĐính chính theo Quốc hội Việt Nam. Cả nước bầu 333 đại biểu, con số 35 trong ảnh gốc bị sai. Ngày 2/3/1946, phiên họp đầu tiên bổ sung 50 ghế cho Việt Nam Quốc dân Đảng và 20 ghế cho Việt Nam Cách mạng Đồng minh Hội.',
}

def append_chapter(data):
    data['chapters'].append(dict(id=4,title='Đảng Cộng sản Việt Nam và Nhà nước của dân, do dân, vì dân',
        topics=['Đảng Cộng sản Việt Nam','Nhà nước dân chủ, pháp quyền, trong sạch, vững mạnh','Vận dụng trong xây dựng Đảng và Nhà nước']))
    source=(Path(__file__).parent/'content/hcm/source-chapters-3-4.md').read_text(encoding='utf-8-sig')
    blocks=re.split(r'<!-- Chương 4, slide (\d+)/44 -->',source)
    assert list(map(int,blocks[1::2]))==list(range(1,45))
    for n,block in enumerate(blocks[2::2],1):
        text=block.split('<details>')[0].strip().split('\n',1)[1]
        text=re.sub(r'^\*(?!\*).*?\*\s*$', '',text,flags=re.M)
        text=re.sub(r'^(?:#+ |> ?)', '',text,flags=re.M).replace('*','')
        text=FIXES.get(n,re.sub(r'\n{3,}', '\n\n',text.strip())).replace('  \n','\n')
        data['sections'].append(dict(id=f'hcm-c4-p{n:02}',chapter=4,page=n,title=text.splitlines()[0].rstrip(':'),text=text))
