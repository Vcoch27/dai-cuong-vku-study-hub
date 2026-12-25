"""Reading order and Vietnamese transcription checked against the 30 PDF pages."""
import json
import unicodedata
from pathlib import Path

TITLES = """Đại đoàn kết dân tộc và đoàn kết quốc tế
Khái niệm đại đoàn kết
Vai trò chiến lược, mục tiêu và nhiệm vụ hàng đầu
Đoàn kết trong từng lĩnh vực và giai đoạn
Chủ thể của khối đại đoàn kết toàn dân tộc
Dân và nhân dân
Trách nhiệm, mục tiêu và đối tượng đoàn kết
Nền tảng của khối đại đoàn kết
Lợi ích chung và các lợi ích khác
Kế thừa truyền thống dân tộc
Khoan dung, độ lượng
Niềm tin vào nhân dân
Mặt trận dân tộc thống nhất
Từ quần chúng đến lực lượng có tổ chức
Ba nguyên tắc xây dựng và hoạt động của Mặt trận
Phương thức xây dựng khối đại đoàn kết
Sức mạnh dân tộc và sức mạnh thời đại
Mục tiêu chung của cách mạng thế giới
Lực lượng cần đoàn kết quốc tế
Cách mạng giải phóng dân tộc và cách mạng thế giới
Đa phương hóa, đa dạng hóa quan hệ đối ngoại
Hữu nghị, hợp tác với các nước
Thống nhất mục tiêu và lợi ích, có lý, có tình
Bốn tầng mặt trận
Đoàn kết trên cơ sở độc lập, tự chủ
Vai trò của nội lực và ngoại lực
Tự giúp mình và tranh thủ sự giúp đỡ
Lợi ích dân tộc và nghĩa vụ quốc tế
Vận dụng trong giai đoạn hiện nay
Phát huy nội lực trong hội nhập quốc tế""".splitlines()

# Diagram labels, photo captions, abbreviations and reading order.
READING = {
 2:'Tư tưởng Hồ Chí Minh về đại đoàn kết là một hệ thống các quan điểm, nguyên tắc, phương pháp tổ chức, tập hợp lực lượng yêu nước một cách rộng rãi và chặt chẽ, nhằm phát huy đến mức cao nhất sức mạnh của dân tộc, đấu tranh cho độc lập dân tộc, dân chủ và chủ nghĩa xã hội.\n\nẢnh Hồ Chí Minh cầm nhịp hát bài “Kết đoàn”.',
 3:'Đại đoàn kết dân tộc là vấn đề chiến lược, quyết định thành công của cách mạng. Đây cũng là mục tiêu và nhiệm vụ hàng đầu của cách mạng Việt Nam.\n\n“Khi nào dân ta đoàn kết muôn người như một thì ta giữ được độc lập, khi nào không đoàn kết được thì bị nước ngoài xâm lấn”.\n\n“Đoàn kết, đoàn kết, đại đoàn kết\nThành công, thành công, đại thành công”.',
 5:'“Đoàn kết của ta không những rộng rãi mà còn đoàn kết lâu dài… Ta đoàn kết để đấu tranh cho thống nhất và độc lập của Tổ quốc. Ta còn phải đoàn kết để xây dựng nước nhà. Ai có tài, có đức, có sức, có lòng phụng sự Tổ quốc và phục vụ nhân dân thì ta đoàn kết với họ”.',
 6:'“Mọi con dân nước Việt”, “mỗi một người con Rồng cháu Tiên”, không phân biệt “già, trẻ, gái trai, giàu nghèo, quý tiện”.\n\nDân, nhân dân vừa là một tập hợp đông đảo quần chúng, vừa là mỗi người Việt Nam.',
 7:'Đoàn kết là trách nhiệm của Đảng và của mỗi chúng ta.\n\nĐoàn kết để đấu tranh cho thống nhất, độc lập của Tổ quốc và xây dựng nước nhà. Đoàn kết với những người có tài, có đức, có sức, có lòng phụng sự Tổ quốc và phục vụ nhân dân.',
 8:'“Đại đoàn kết tức là trước hết phải đoàn kết đa số nhân dân, mà đại đa số nhân dân ta là công nhân, nông dân và các tầng lớp nhân dân lao động khác”.\n\n“Trong sự nghiệp cách mạng, trong sự nghiệp xây dựng xã hội chủ nghĩa, lao động trí óc có một vai trò quan trọng và vẻ vang” và công, nông, trí cần đoàn kết chặt chẽ thành một khối.',
 9:'Phải lấy lợi ích chung làm điểm quy tụ, đồng thời tôn trọng các lợi ích khác.',
 10:'Kế thừa truyền thống yêu nước, nhân nghĩa, đoàn kết của dân tộc.',
 11:'Phải có lòng khoan dung, độ lượng đối với con người.',
 12:'Phải có niềm tin vào nhân dân.\n\n“Dễ trăm lần không dân cũng chịu, khó vạn lần dân liệu cũng xong”.',
 13:'Mặt trận dân tộc thống nhất là hình thức tổ chức của khối đại đoàn kết toàn dân tộc.\n\nHồ Chí Minh khẳng định sức mạnh đoàn kết của nhân dân qua những thắng lợi của Mặt trận dân tộc thống nhất. Với sự cố gắng của mọi người và sự ủng hộ của toàn dân, Mặt trận Tổ quốc góp phần xây dựng một nước Việt Nam hòa bình, thống nhất, độc lập, dân chủ và giàu mạnh.\n\nHồ Chí Minh toàn tập, tập 8, tr. 68. Ảnh Mặt trận Dân tộc Giải phóng miền Nam Việt Nam.',
 14:'Toàn dân trở thành lực lượng to lớn, có sức mạnh vô địch khi được giác ngộ về mục tiêu, được tổ chức lại thành một khối và hoạt động theo một đường lối chính trị đúng đắn.',
 15:'1. Lấy liên minh công nhân, nông dân, trí thức làm nền tảng, dưới sự lãnh đạo của Đảng.\n2. Hoạt động theo nguyên tắc hiệp thương dân chủ trên cơ sở thống nhất về lợi ích.\n3. Đoàn kết lâu dài, chặt chẽ, thật sự, chân thành, thân ái giúp đỡ nhau cùng tiến bộ.',
 16:'1. Làm tốt công tác vận động quần chúng.\n2. Thành lập đoàn thể, tổ chức quần chúng phù hợp với từng đối tượng.\n3. Tập hợp và đoàn kết các đoàn thể, tổ chức quần chúng trong Mặt trận dân tộc thống nhất.',
 17:'Đoàn kết quốc tế nhằm kết hợp sức mạnh dân tộc với sức mạnh thời đại, tạo ra sức mạnh tổng hợp cho cách mạng.\n\nSức mạnh dân tộc gắn với cả yếu tố địa lý và chính trị. Trong thiên thời, địa lợi, nhân hòa, nhân hòa là yếu tố quan trọng và quyết định. Nhân hòa là sự nhất trí của mọi người.\n\nDân là quý nhất, là gốc của nước và cách mạng. Dân là chủ, mọi quyền hành và lực lượng đều ở nơi dân. Dân có quyền, đồng thời có nghĩa vụ và trách nhiệm với đất nước.',
 18:'Thực hiện đoàn kết quốc tế nhằm góp phần cùng nhân dân thế giới thực hiện thắng lợi các mục tiêu cách mạng của thời đại.',
 19:'Muốn cứu nước và giải phóng dân tộc phải đi theo con đường cách mạng vô sản. Quan hệ quốc tế làm cho vận mệnh mỗi dân tộc không tách rời vận mệnh chung của thế giới.\n\nPhải liên minh chiến đấu chặt chẽ giữa các nước thuộc địa với giai cấp vô sản ở các nước đế quốc để chiến thắng kẻ thù chung.\n\nẢnh các đảng viên Xã hội Pháp tuần hành ủng hộ Quốc tế III với khẩu hiệu “Vô sản tất cả các nước liên hiệp lại!”.',
 20:'Cách mạng giải phóng dân tộc là bộ phận khăng khít của cách mạng vô sản trên phạm vi toàn thế giới. Cách mạng giải phóng dân tộc phải phát triển thành cách mạng xã hội chủ nghĩa mới giành được thắng lợi hoàn toàn.\n\nNguyễn Ái Quốc kêu gọi những người bị bóc lột thuộc mọi chủng tộc đoàn kết chống áp bức vì hòa bình, tự do và ấm no. Đoàn kết quốc tế là nhân tố bảo đảm thắng lợi của cách mạng Việt Nam.\n\nẢnh Chủ tịch Hồ Chí Minh tiếp Chủ tịch Mao Trạch Đông.',
 21:'Hồ Chí Minh sớm có tư tưởng đa phương hóa, đa dạng hóa quan hệ đối ngoại. Tiến bộ chung phụ thuộc vào sự phát triển của chủ nghĩa quốc tế. Văn minh đem lại lợi ích khi các quan hệ quốc tế được mở rộng và tăng cường.',
 22:'“Chính sách ngoại giao của Chính phủ thì chỉ có một điều tức là thân thiện với tất cả các nước dân chủ trên thế giới để giữ gìn hòa bình”.\nHồ Chí Minh toàn tập, tập 5, tr. 30.\n\n“Thái độ nước Việt Nam đối với những nước Á Châu là một thái độ anh em, đối với ngũ cường là một thái độ bạn bè”.\nHồ Chí Minh toàn tập, tập 5, tr. 136.',
 23:'Đoàn kết trên cơ sở thống nhất mục tiêu và lợi ích, có lý, có tình.\n\nẢnh tư liệu về quan hệ với Pháp, Trung Quốc và Campuchia. Chủ tịch Hồ Chí Minh đón Thủ tướng Chu Ân Lai đến thăm Việt Nam tháng 5/1960. Một ảnh khác ghi lại cuộc gặp với Mao Trạch Đông.',
 24:'Bốn tầng mặt trận\n\n1. Mặt trận đại đoàn kết dân tộc.\n2. Mặt trận đoàn kết Việt – Miên – Lào.\n3. Mặt trận nhân dân Á – Phi.\n4. Mặt trận nhân dân thế giới đoàn kết với Việt Nam.',
 25:'Đoàn kết trên cơ sở độc lập, tự chủ.\n\nRô-mét Chan-đra, nguyên Chủ tịch Hội đồng Hòa bình thế giới, nhắc đến ngọn cờ Hồ Chí Minh ở bất cứ nơi nào nhân dân chiến đấu cho độc lập, tự do, cho hòa bình và công lý, cho một thế giới mới và chống đói nghèo.',
 26:'“Tự lực cánh sinh, dựa vào sức mình là chính”. Muốn nhận sự giúp đỡ phải tự giúp mình trước. Một dân tộc không tự lực cánh sinh mà ngồi chờ dân tộc khác giúp đỡ thì không xứng đáng được hưởng độc lập.\n\nNguồn lực nội sinh giữ vai trò quyết định. Nguồn lực ngoại sinh cần thiết nhưng phát huy tác dụng thông qua nguồn lực nội sinh.',
 27:'“Muốn người ta giúp cho, thì trước hết mình phải tự giúp lấy mình đã”.\n\nMột dân tộc phải tự lực cánh sinh. Muốn được giúp đỡ còn phải có đường lối độc lập, tự chủ đúng đắn. Việt Nam đã thực hiện điều đó trong kháng chiến chống Pháp, chống Mỹ.',
 28:'Kết hợp nhuần nhuyễn lợi ích dân tộc và nghĩa vụ quốc tế. Cùng chung chiến hào chống Pháp, chống Mỹ, cùng giành thắng lợi.\n\n“Giúp bạn là tự giúp mình”.',
 29:'1. Quán triệt tư tưởng Hồ Chí Minh về đoàn kết toàn dân tộc và đoàn kết quốc tế trong hoạch định chủ trương, đường lối của Đảng.\n2. Xây dựng khối đoàn kết toàn dân tộc trên nền tảng liên minh công – nông – trí dưới sự lãnh đạo của Đảng.\n3. Kết hợp đoàn kết toàn dân tộc với đoàn kết quốc tế.',
 30:'Phát huy sức mạnh đại đoàn kết toàn dân tộc dưới ánh sáng tư tưởng Hồ Chí Minh.\n\nKhơi dậy và phát huy tối đa nội lực, nâng cao hiệu quả hợp tác quốc tế, nâng cao ý chí tự lực tự cường, giữ vững bản sắc dân tộc trong quá trình hội nhập quốc tế. Trong hợp tác cần giữ vững định hướng xã hội chủ nghĩa.',
}

def append_chapter(data):
    pages=json.loads((Path(__file__).parent/'content/hcm/slide-manifest.json').read_text(encoding='utf-8'))
    data['chapters'].append(dict(id=5,title=TITLES[0],topics=['Đại đoàn kết toàn dân tộc','Đoàn kết quốc tế',TITLES[28]]))
    for p,title in zip((p for p in pages if p['chapter']==5),TITLES,strict=True):
        n=p['slide']
        text=READING.get(n,' '.join(p['text'].split()))
        data['sections'].append(dict(id=f'hcm-c5-p{n:02}',chapter=5,page=n,title=title,text=unicodedata.normalize('NFC',text)))
