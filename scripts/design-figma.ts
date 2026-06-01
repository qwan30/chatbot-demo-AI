import { MCPClientManager } from '../.claude/skills/vc-mcp-management/scripts/mcp-client.ts';

const manager = new MCPClientManager();

async function call(toolName: string, args: any): Promise<any> {
  const res = await manager.callTool('figma-mcp-go', toolName, args);
  if (res.isError) {
    throw new Error(`Tool ${toolName} failed: ${JSON.stringify(res)}`);
  }
  const text = res.content[0].text;
  try {
    return JSON.parse(text);
  } catch (e) {
    return text;
  }
}

// Design Token Colors
const COLORS = {
  primary: '#6B54FB',     // Vibrant Indigo
  secondary: '#A67DE5',   // Lavender Purple
  cta: '#02AD54',         // Emerald Green (Success)
  bgApp: '#F6F7FA',       // Light Neutral Background
  bgSidebar: '#F6F7FA',   // Sidebar Background
  bgChat: '#FFFFFF',       // Chat Panel Background
  bgCard: '#FFFFFF',       // Card Background
  border: '#E4E7EC',      // Soft Border Grey
  textPrimary: '#0F172A', // Slate 900
  textMuted: '#475569',   // Slate 600
  textLight: '#94A3B8',   // Slate 400
  successBg: '#DCFCE7',   // Green 100
  successText: '#02AD54',  // Emerald Green Text
  warningText: '#FEB923',  // Amber 600
  warningBg: '#FFF8E6',    // Light Amber
  accentPurple: '#736CF4'  // Medium Indigo-Purple
};

// Help helper functions
async function drawRect(parentId: string, name: string, x: number, y: number, w: number, h: number, fillColor: string, cornerRadius = 0) {
  const result = await call('create_rectangle', {
    parentId,
    name,
    x,
    y,
    width: w,
    height: h,
    fillColor,
    cornerRadius
  });
  return result.id;
}

async function drawText(parentId: string, name: string, text: string, x: number, y: number, fontSize = 14, fontStyle = 'Regular', fillColor = COLORS.textPrimary) {
  let style = fontStyle;
  if (style === 'SemiBold') {
    style = 'Bold';
  } else if (style === 'Medium') {
    style = 'Regular';
  }
  const result = await call('create_text', {
    parentId,
    name,
    text,
    x,
    y,
    fontSize,
    fontStyle: style,
    fontFamily: 'Inter',
    fillColor
  });
  return result.id;
}

async function drawNumberCircle(parentId: string, numStr: string, x: number, y: number, circleColor: string) {
  const ellipseId = await drawEllipse(parentId, `Circle-${numStr}`, x, y, 20, 20, circleColor);
  const textX = x + (numStr === '1' ? 7 : 6);
  const textY = y + 3;
  await drawText(parentId, `NumText-${numStr}`, numStr, textX, textY, 11, 'Bold', '#FFFFFF');
}

async function drawFrame(parentId: string, name: string, x: number, y: number, w: number, h: number, fillColor: string, layoutMode = 'NONE', itemSpacing = 0) {
  const result = await call('create_frame', {
    parentId,
    name,
    x,
    y,
    width: w,
    height: h,
    fillColor,
    layoutMode,
    itemSpacing
  });
  return result.id;
}

async function drawEllipse(parentId: string, name: string, x: number, y: number, w: number, h: number, fillColor: string) {
  const result = await call('create_ellipse', {
    parentId,
    name,
    x,
    y,
    width: w,
    height: h,
    fillColor
  });
  return result.id;
}

// Master main method to run the single-screen builder
async function main() {
  console.log('Figma Design Execution Started...');
  
  try {
    // 1. Connect to Figma
    await manager.loadConfig('.claude/.mcp.json');
    await manager.connectAll();
    
    // 2. Retrieve pages
    console.log('Retrieving pages in Figma file...');
    const pagesInfo = await call('get_pages', {});
    
    let targetPageId = '';
    const targetPageName = 'AI Job Assistant V4';
    
    const existingPage = pagesInfo.pages.find((p: any) => p.name === targetPageName);
    if (existingPage) {
      targetPageId = existingPage.id;
    } else {
      console.log(`Page "${targetPageName}" not found. Creating it...`);
      if (pagesInfo.pages.length === 1 && (pagesInfo.pages[0].name === 'Page 1' || pagesInfo.pages[0].name === 'Untitled' || pagesInfo.pages[0].name === 'Page')) {
        await call('rename_page', { newName: targetPageName, pageId: pagesInfo.pages[0].id });
        targetPageId = pagesInfo.pages[0].id;
      } else {
        const newPageResult = await call('add_page', { name: targetPageName });
        targetPageId = newPageResult.id;
      }
    }
    
    console.log(`Navigating to target page: ${targetPageId}`);
    await call('navigate_to_page', { pageId: targetPageId });
    
    // 3. Clean up existing nodes on the page
    console.log('Cleaning up previous frames on the page...');
    const pageDoc = await call('get_design_context', { depth: 1 });
    if (pageDoc.children && pageDoc.children.length > 0) {
      const nodeIdsToDelete = pageDoc.children.map((c: any) => c.id);
      console.log('Deleting existing frames:', nodeIdsToDelete);
      await call('delete_nodes', { nodeIds: nodeIdsToDelete });
    }
    
    // 4. Create the Master Frame (1440x900)
    console.log('Creating Master Frame (1440x900)...');
    const screenFrameId = await drawFrame(targetPageId, 'AI Job Assistant - Main Screen', 0, 0, 1440, 900, COLORS.bgApp);
    
    // 5. Draw Top Navigation (1440x64)
    console.log('Drawing Top Navigation...');
    const topNav = await drawFrame(screenFrameId, 'Top Navigation', 0, 0, 1440, 64, '#FFFFFF');
    await drawRect(topNav, 'Divider', 0, 63, 1440, 1, COLORS.border);
    await drawText(topNav, 'Logo', 'AITasker AI Assistant', 24, 20, 18, 'Bold', COLORS.primary);
    
    // Nav links
    const tabs = ['Dashboard', 'My Jobs', 'Messages', 'Talents', 'Payments'];
    let tabX = 220;
    for (const tab of tabs) {
      const isMessages = tab === 'Messages';
      await drawText(topNav, `Tab - ${tab}`, tab, tabX, 22, 14, tab === 'Dashboard' ? 'SemiBold' : 'Regular', tab === 'Dashboard' ? COLORS.primary : COLORS.textMuted);
      if (isMessages) {
        // Red badge count
        const badge = await drawRect(topNav, 'Messages Badge', tabX + 68, 20, 16, 16, '#EF4444', 8);
        await drawText(topNav, 'Messages Count', '3', tabX + 73, 22, 10, 'Bold', '#FFFFFF');
      }
      tabX += 100;
    }
    
    // Post job button
    const postBtn = await drawRect(topNav, 'Post Job Button', 1080, 14, 116, 36, COLORS.primary, 6);
    await drawText(topNav, 'Post Job Label', '+ Post a Job', 1104, 22, 14, 'Medium', '#FFFFFF');
    
    // User profile section
    await drawText(topNav, 'Active User', 'Nguyễn Anh Client', 1230, 22, 14, 'SemiBold', COLORS.textPrimary);
    const avatarImg = await drawEllipse(topNav, 'User Avatar', 1370, 14, 36, 36, '#CBD5E1');
    
    // 6. Draw Left Sidebar (240x836)
    console.log('Drawing Left Sidebar...');
    const sidebar = await drawFrame(screenFrameId, 'Sidebar Navigation', 0, 64, 240, 836, COLORS.bgSidebar);
    await drawRect(sidebar, 'Divider', 239, 0, 1, 836, COLORS.border);
    
    const sidebarLinks = [
      { label: 'Overview', active: false, badge: '' },
      { label: 'AI Job Assistant', active: true, badge: 'New' },
      { label: 'My Projects', active: false, badge: '' },
      { label: 'Saved Talents', active: false, badge: '' },
      { label: 'Proposals', active: false, badge: '' },
      { label: 'Contracts', active: false, badge: '' },
      { label: 'Invoices', active: false, badge: '' },
      { label: 'Favorites', active: false, badge: '' }
    ];
    
    let linkY = 24;
    for (const link of sidebarLinks) {
      if (link.active) {
        await drawRect(sidebar, 'Active Link Highlight', 12, linkY - 6, 216, 36, '#E7E6FD', 6);
        await drawText(sidebar, link.label, `▸ ${link.label}`, 24, linkY, 14, 'SemiBold', COLORS.primary);
      } else {
        await drawText(sidebar, link.label, `  ${link.label}`, 24, linkY, 14, 'Regular', COLORS.textMuted);
      }
      
      if (link.badge) {
        const badgeBg = await drawRect(sidebar, `${link.label} Badge`, 164, linkY - 2, 38, 18, '#DCFCE7', 9);
        await drawText(sidebar, `${link.label} Badge Label`, link.badge, 172, linkY, 10, 'Medium', '#15803D');
      }
      
      linkY += 40;
    }
    
    // Pro Matching Banner
    const proBanner = await drawRect(sidebar, 'Pro Banner Card', 16, 560, 208, 140, '#EEF1FE', 12);
    await drawText(sidebar, 'Pro Title', 'AI-Powered Matching', 28, 576, 13, 'Bold', COLORS.textPrimary);
    await drawText(sidebar, 'Pro Desc', 'Get matched with top AI\nfreelancers in minutes.', 28, 600, 11, 'Regular', COLORS.textMuted);
    const upgradeBtn = await drawRect(sidebar, 'Upgrade Button', 28, 646, 184, 32, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: upgradeBtn, color: COLORS.primary, strokeWeight: 1 });
    await drawText(sidebar, 'Upgrade Label', '👑 Upgrade to Pro', 64, 654, 11, 'SemiBold', COLORS.primary);
    
    // Help link
    await drawText(sidebar, 'Help Link', '❓ Need help? Support Center', 24, 760, 13, 'Medium', COLORS.textMuted);
    
    // 7. Draw Middle Chat Panel (400x836)
    console.log('Drawing Middle Chat Panel...');
    const chatPanel = await drawFrame(screenFrameId, 'AI Chat Panel', 240, 64, 400, 836, COLORS.bgChat);
    await drawRect(chatPanel, 'Divider', 399, 0, 1, 836, COLORS.border);
    
    // Chat Header
    await drawText(chatPanel, 'Chat Title', 'AI Job Assistant', 24, 24, 18, 'Bold', COLORS.textPrimary);
    await drawText(chatPanel, 'Chat Subtitle', 'Your copilot for creating the perfect job post.', 24, 48, 12, 'Regular', COLORS.textMuted);
    
    const historyBtn = await drawRect(chatPanel, 'History Button', 290, 22, 86, 28, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: historyBtn, color: COLORS.border, strokeWeight: 1 });
    await drawText(chatPanel, 'History Label', '🕒 History', 308, 28, 12, 'Medium', COLORS.textMuted);
    
    // Chat History Messages
    let msgY = 100;
    
    // Message 1: User
    await drawRect(chatPanel, 'msg1 bg', 100, msgY, 276, 68, '#EEF1FE', 8);
    await drawText(chatPanel, 'msg1 sender', 'You', 112, msgY + 8, 11, 'Bold', COLORS.primary);
    await drawText(chatPanel, 'msg1 text', 'Tôi muốn làm chatbot AI cho shop mỹ phẩm.', 112, msgY + 24, 13, 'Regular', COLORS.textPrimary);
    await drawText(chatPanel, 'msg1 time', '10:21 AM ✓✓', 315, msgY + 48, 10, 'Regular', COLORS.textLight);
    
    msgY += 84;
    
    // Message 2: AI
    await drawEllipse(chatPanel, 'AI avatar 1', 24, msgY, 32, 32, COLORS.primary);
    const msg2Bg = await drawRect(chatPanel, 'msg2 bg', 68, msgY, 308, 92, '#FBFBFC', 8);
    await call('set_strokes', { nodeId: msg2Bg, color: COLORS.border, strokeWeight: 1 });
    await drawText(chatPanel, 'msg2 sender', 'AI Assistant', 80, msgY + 8, 11, 'Bold', COLORS.textPrimary);
    await drawText(chatPanel, 'msg2 text', 'Em đã tạo bản mô tả job draft dựa trên yêu cầu\ncủa bạn. Bạn có thể chỉnh sửa bằng cách chat\nvới mình nhé!', 80, msgY + 24, 12, 'Regular', COLORS.textMuted);
    await drawText(chatPanel, 'msg2 time', '10:21 AM', 320, msgY + 74, 10, 'Regular', COLORS.textLight);
    
    msgY += 108;
    
    // Message 3: User
    await drawRect(chatPanel, 'msg3 bg', 100, msgY, 276, 68, '#EEF1FE', 8);
    await drawText(chatPanel, 'msg3 sender', 'You', 112, msgY + 8, 11, 'Bold', COLORS.primary);
    await drawText(chatPanel, 'msg3 text', 'Budget tối đa 800 USD, làm MVP trước.', 112, msgY + 24, 13, 'Regular', COLORS.textPrimary);
    await drawText(chatPanel, 'msg3 time', '10:22 AM ✓✓', 315, msgY + 48, 10, 'Regular', COLORS.textLight);
    
    msgY += 84;
    
    // Message 4: AI (Updated)
    await drawEllipse(chatPanel, 'AI avatar 2', 24, msgY, 32, 32, COLORS.primary);
    const msg4Bg = await drawRect(chatPanel, 'msg4 bg', 68, msgY, 308, 92, '#FBFBFC', 8);
    await call('set_strokes', { nodeId: msg4Bg, color: COLORS.border, strokeWeight: 1 });
    await drawText(chatPanel, 'msg4 sender', 'AI Assistant', 80, msgY + 8, 11, 'Bold', COLORS.textPrimary);
    await drawText(chatPanel, 'msg4 text', 'Đã cập nhật budget và scope thành MVP.', 80, msgY + 24, 13, 'Regular', COLORS.textMuted);
    
    const updBadge = await drawRect(chatPanel, 'Updated Badge', 80, msgY + 48, 86, 20, '#E7E6FD', 4);
    await drawText(chatPanel, 'Updated Badge Label', '✨ Đã cập nhật', 88, msgY + 52, 10, 'Medium', COLORS.accentPurple);
    await drawText(chatPanel, 'msg4 time', '10:22 AM', 320, msgY + 74, 10, 'Regular', COLORS.textLight);
    
    // Chat Bottom Actions
    // Chips
    const suggestions = ['Giảm budget', 'Mở rộng scope', 'Thêm website', 'Thêm ngôn ngữ', 'Timeline'];
    let chipX = 24;
    let chipY = 560;
    for (const chip of suggestions) {
      const chipBg = await drawRect(chatPanel, `Chip - ${chip}`, chipX, chipY, 110, 28, '#F7F8FA', 14);
      await call('set_strokes', { nodeId: chipBg, color: COLORS.border, strokeWeight: 1 });
      await drawText(chatPanel, `${chip} label`, chip, chipX + 12, chipY + 6, 11, 'Medium', COLORS.primary);
      chipX += 116;
      if (chipX > 320) {
        chipX = 24;
        chipY += 34;
      }
    }
    
    // Textarea Box
    const textareaBg = await drawRect(chatPanel, 'Input Box', 24, 640, 352, 80, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: textareaBg, color: COLORS.border, strokeWeight: 1 });
    await drawText(chatPanel, 'Input Placeholder', 'Nhập yêu cầu của bạn...', 40, 656, 13, 'Regular', COLORS.textLight);
    
    // Icons in textarea bottom
    await drawText(chatPanel, 'Attach Icon', '📎', 40, 694, 14, 'Regular', COLORS.textLight);
    await drawText(chatPanel, 'Smiley Icon', '😊', 70, 694, 14, 'Regular', COLORS.textLight);
    await drawText(chatPanel, 'Star Icon', '⭐', 100, 694, 14, 'Regular', COLORS.textLight);
    
    // Circular blue Send button
    await drawEllipse(chatPanel, 'Send Button Bg', 328, 680, 40, 40, COLORS.primary);
    await drawText(chatPanel, 'Send Icon', '✈', 341, 690, 16, 'Bold', '#FFFFFF');
    
    // Disclaimer
    await drawText(chatPanel, 'Disclaimer Label', 'AI Assistant có thể mắc lỗi. Vui lòng kiểm tra thông tin quan trọng.', 24, 740, 10, 'Regular', COLORS.textLight);
    
    // 8. Draw Right Preview Pane (800x836)
    console.log('Drawing Right Preview Panel...');
    const previewPanel = await drawFrame(screenFrameId, 'Job Draft Preview Panel', 640, 64, 800, 836, COLORS.bgApp);
    
    // Preview Header
    await drawText(previewPanel, 'Preview Header Title', 'Job Draft Preview', 40, 24, 20, 'Bold', COLORS.textPrimary);
    
    // Badges next to title
    const previewBadge1 = await drawRect(previewPanel, 'Badge AI', 230, 24, 94, 24, COLORS.successBg, 12);
    await drawText(previewPanel, 'Badge AI Label', 'AI Generated', 242, 29, 11, 'Bold', COLORS.successText);
    
    const previewBadge2 = await drawRect(previewPanel, 'Badge Draft', 332, 24, 48, 24, '#E2E8F0', 12);
    await drawText(previewPanel, 'Badge Draft Label', 'Draft', 343, 29, 11, 'Bold', COLORS.textMuted);
    
    // Copy Link button
    const copyLinkBtn = await drawRect(previewPanel, 'Copy Link Button', 630, 20, 86, 28, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: copyLinkBtn, color: COLORS.border, strokeWeight: 1 });
    await drawText(previewPanel, 'Copy Link Label', '🔗 Copy Link', 644, 26, 12, 'Medium', COLORS.textMuted);
    
    // Options button
    const optionsBtn = await drawRect(previewPanel, 'Options Button', 726, 20, 34, 28, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: optionsBtn, color: COLORS.border, strokeWeight: 1 });
    await drawText(previewPanel, 'Options Label', '•••', 734, 24, 12, 'Bold', COLORS.textMuted);
    
    // Sub-bar Metadata
    await drawText(previewPanel, 'Metadata Nguồn', '✨ Nguồn dữ liệu: AI Suggestion', 40, 60, 11, 'Medium', COLORS.primary);
    await drawText(previewPanel, 'Metadata ID', 'ID: SUG-2024-000128', 530, 60, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'Metadata Time', 'Tạo lúc: 10:22 AM', 660, 60, 11, 'Regular', COLORS.textLight);
    
    // TWO-COLUMN CONTENT GRID
    const col1X = 40;
    const col2X = 460;
    const col1W = 400;
    const col2W = 300;
    
    // -------------------------------------------------------------
    // LEFT COLUMN CARDS
    // -------------------------------------------------------------
    
    // Card 1: Thông tin chính (y=90, h=190)
    let cardY = 90;
    const c1 = await drawRect(previewPanel, 'Card 1', col1X, cardY, col1W, 190, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c1, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '1', col1X + 16, cardY + 14, COLORS.primary);
    await drawText(previewPanel, 'c1 header', 'Thông tin chính', col1X + 44, cardY + 16, 14, 'Bold', COLORS.textPrimary);
    await drawText(previewPanel, 'c1 edit', '✏', col1X + 368, cardY + 16, 12, 'Regular', COLORS.textLight);
    
    await drawText(previewPanel, 'c1 title label', 'Title', col1X + 16, cardY + 44, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c1 title val', 'AI Chatbot cho shop mỹ phẩm', col1X + 16, cardY + 58, 14, 'Bold', COLORS.textPrimary);
    
    await drawText(previewPanel, 'c1 domain label', 'Business Domain', col1X + 16, cardY + 90, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c1 domain val', 'E-commerce / Retail', col1X + 16, cardY + 104, 13, 'SemiBold', COLORS.textPrimary);
    
    await drawText(previewPanel, 'c1 outcome label', 'Expected Outcome', col1X + 16, cardY + 134, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c1 outcome val', 'Tăng trải nghiệm khách hàng, tư vấn sản phẩm 24/7 và hỗ trợ FAQ.', col1X + 16, cardY + 148, 12, 'Regular', COLORS.textMuted);
    
    cardY += 204;
    
    // Card 2: Mô tả yêu cầu (y=294, h=170)
    const c2 = await drawRect(previewPanel, 'Card 2', col1X, cardY, col1W, 170, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c2, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '2', col1X + 16, cardY + 14, COLORS.primary);
    await drawText(previewPanel, 'c2 header', 'Mô tả yêu cầu', col1X + 44, cardY + 16, 14, 'Bold', COLORS.textPrimary);
    await drawText(previewPanel, 'c2 edit', '✏', col1X + 368, cardY + 16, 12, 'Regular', COLORS.textLight);
    
    await drawText(previewPanel, 'c2 raw label', 'Original Description', col1X + 16, cardY + 40, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c2 raw val', 'Tôi muốn làm chatbot AI cho shop mỹ phẩm.', col1X + 16, cardY + 54, 12, 'Regular', COLORS.textMuted);
    
    await drawText(previewPanel, 'c2 official label', 'Official Description', col1X + 16, cardY + 84, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c2 official val', 'Phát triển chatbot AI cho shop mỹ phẩm, có khả năng tư vấn sản phẩm,\ntrả lời FAQ và hỗ trợ khách hàng 24/7. Làm bản MVP trước với các tính\nnăng cốt lõi.', col1X + 16, cardY + 98, 11, 'Regular', COLORS.textMuted);
    
    cardY += 184;
    
    // Card 3: Kỹ năng yêu cầu (y=478, h=90)
    const c3 = await drawRect(previewPanel, 'Card 3', col1X, cardY, col1W, 90, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c3, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '3', col1X + 16, cardY + 14, COLORS.primary);
    await drawText(previewPanel, 'c3 header', 'Kỹ năng yêu cầu', col1X + 44, cardY + 16, 14, 'Bold', COLORS.textPrimary);
    
    // Skill tags
    const skills = ['AI Chatbot', 'NLP', 'Node.js / Python', 'OpenAI API', 'RAG', '+2'];
    let skX = col1X + 16;
    let skY = cardY + 44;
    for (const sk of skills) {
      const isMore = sk.startsWith('+');
      const skBg = await drawRect(previewPanel, `skill - ${sk}`, skX, skY, isMore ? 32 : 84, 22, isMore ? '#E7E6FD' : '#EEF1FE', 4);
      await drawText(previewPanel, `skill label - ${sk}`, sk, skX + 6, skY + 4, 10, 'Medium', isMore ? COLORS.textMuted : COLORS.primary);
      skX += isMore ? 38 : 90;
      if (skX > col1X + 380) {
        skX = col1X + 16;
        skY += 28;
      }
    }
    
    // -------------------------------------------------------------
    // RIGHT COLUMN CARDS
    // -------------------------------------------------------------
    let rightCardY = 90;
    
    // Card 4: Ngân sách (y=90, h=96)
    const c4 = await drawRect(previewPanel, 'Card 4', col2X, rightCardY, col2W, 96, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c4, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '4', col2X + 16, rightCardY + 12, COLORS.secondary);
    await drawText(previewPanel, 'c4 header', 'Ngân sách', col2X + 44, rightCardY + 14, 14, 'Bold', COLORS.textPrimary);
    await drawText(previewPanel, 'c4 edit', '✏', col2X + 268, rightCardY + 14, 12, 'Regular', COLORS.textLight);
    
    await drawText(previewPanel, 'c4 type label', 'Budget Type', col2X + 16, rightCardY + 40, 11, 'Regular', COLORS.textLight);
    const fixedBadge = await drawRect(previewPanel, 'fixed badge', col2X + 100, rightCardY + 38, 72, 18, '#DCFCE7', 9);
    await drawText(previewPanel, 'fixed badge label', 'Fixed Price', col2X + 108, rightCardY + 41, 10, 'Bold', '#15803D');
    
    await drawText(previewPanel, 'c4 range label', 'Budget Range', col2X + 16, rightCardY + 68, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c4 range val', '$500 - $800 USD', col2X + 100, rightCardY + 66, 13, 'Bold', COLORS.textPrimary);
    
    rightCardY += 110;
    
    // Card 5: Thời gian (y=200, h=96)
    const c5 = await drawRect(previewPanel, 'Card 5', col2X, rightCardY, col2W, 96, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c5, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '5', col2X + 16, rightCardY + 12, COLORS.secondary);
    await drawText(previewPanel, 'c5 header', 'Thời gian', col2X + 44, rightCardY + 14, 14, 'Bold', COLORS.textPrimary);
    await drawText(previewPanel, 'c5 edit', '✏', col2X + 268, rightCardY + 14, 12, 'Regular', COLORS.textLight);
    
    await drawText(previewPanel, 'c5 timeline label', 'Timeline', col2X + 16, rightCardY + 40, 11, 'Regular', COLORS.textLight);
    const mvpBadge = await drawRect(previewPanel, 'mvp badge', col2X + 100, rightCardY + 38, 48, 18, '#E7E6FD', 9);
    await drawText(previewPanel, 'mvp badge label', 'MVP', col2X + 112, rightCardY + 41, 10, 'Bold', COLORS.primary);
    
    await drawText(previewPanel, 'c5 deadline label', 'Deadline', col2X + 16, rightCardY + 68, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c5 deadline val', 'Không bắt buộc', col2X + 100, rightCardY + 66, 12, 'Regular', COLORS.textMuted);
    
    rightCardY += 110;
    
    // Card 6: Kinh nghiệm (y=310, h=96)
    const c6 = await drawRect(previewPanel, 'Card 6', col2X, rightCardY, col2W, 96, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c6, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '6', col2X + 16, rightCardY + 12, COLORS.warningText);
    await drawText(previewPanel, 'c6 header', 'Kinh nghiệm', col2X + 44, rightCardY + 14, 14, 'Bold', COLORS.textPrimary);
    await drawText(previewPanel, 'c6 edit', '✏', col2X + 268, rightCardY + 14, 12, 'Regular', COLORS.textLight);
    
    await drawText(previewPanel, 'c6 level label', 'Experience Level', col2X + 16, rightCardY + 40, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'c6 level val', 'Intermediate', col2X + 16, rightCardY + 58, 14, 'Bold', COLORS.textPrimary);

    // -------------------------------------------------------------
    // BOTTOM THREE-COLUMN LAYOUT CARDS (y=580)
    // -------------------------------------------------------------
    const bY = 580;
    const bW = 224;
    const bH = 190;
    
    // Card 7: Milestones đề xuất
    const c7 = await drawRect(previewPanel, 'Card 7 Milestones', 40, bY, bW, bH, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c7, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '7', 52, bY + 12, COLORS.cta);
    await drawText(previewPanel, 'c7 header', 'Milestones đề xuất', 80, bY + 15, 12, 'Bold', COLORS.textPrimary);
    
    // Milestones list
    const mStones = [
      { text: '1. Khảo sát & lên kế hoạch', p: '20%', d: '2 ngày' },
      { text: '2. Phát triển MVP Chatbot', p: '50%', d: '8 ngày' },
      { text: '3. Kiểm thử & tối ưu', p: '20%', d: '3 ngày' },
      { text: '4. Bàn giao & hướng dẫn', p: '10%', d: '1 ngày' }
    ];
    let stoneY = bY + 36;
    for (const stone of mStones) {
      await drawText(previewPanel, `stone text ${stone.text}`, stone.text, 52, stoneY, 10, 'Regular', COLORS.textMuted);
      await drawText(previewPanel, `stone num ${stone.text}`, `${stone.p} • ${stone.d}`, 196, stoneY, 9, 'Bold', COLORS.primary);
      stoneY += 22;
    }
    await drawText(previewPanel, 'c7 edit link', '🔗 Chỉnh sửa milestones', 52, bY + 158, 11, 'SemiBold', COLORS.primary);

    // Card 8: Câu hỏi cần làm rõ
    const c8 = await drawRect(previewPanel, 'Card 8 Questions', 288, bY, bW, bH, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c8, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '8', 300, bY + 12, COLORS.primary);
    await drawText(previewPanel, 'c8 header', 'Câu hỏi cần làm rõ', 328, bY + 15, 12, 'Bold', COLORS.textPrimary);
    
    const questions = [
      '• Shop có website hoặc nền tảng\n  hiện tại chưa?',
      '• Chatbot cần hỗ trợ những\n  ngôn ngữ nào?',
      '• Có cần tích hợp CRM hoặc công\n  cụ khác không?'
    ];
    let qY = bY + 36;
    for (const q of questions) {
      await drawText(previewPanel, `q text ${q}`, q, 300, qY, 10, 'Regular', COLORS.textMuted);
      qY += 34;
    }
    await drawText(previewPanel, 'c8 link', 'Xem tất cả (3)', 300, bY + 158, 11, 'SemiBold', COLORS.primary);

    // Card 9: Rủi ro & lưu ý
    const c9 = await drawRect(previewPanel, 'Card 9 Risks', 536, bY, bW, bH, '#FFFFFF', 8);
    await call('set_strokes', { nodeId: c9, color: COLORS.border, strokeWeight: 1 });
    await drawNumberCircle(previewPanel, '9', 548, bY + 12, '#FE8053');
    await drawText(previewPanel, 'c9 header', 'Rủi ro & lưu ý', 576, bY + 15, 12, 'Bold', COLORS.textPrimary);
    
    // Risk items with icons
    await drawText(previewPanel, 'risk1 icon', '⚠️', 548, bY + 38, 12, 'Bold', COLORS.warningText);
    await drawText(previewPanel, 'risk1 text', 'Budget phù hợp cho MVP, hạn chế\nthêm tính năng mở rộng.', 566, bY + 38, 10, 'Regular', COLORS.textMuted);
    
    await drawText(previewPanel, 'risk2 icon', '⚠️', 548, bY + 84, 12, 'Bold', COLORS.warningText);
    await drawText(previewPanel, 'risk2 text', 'Thời gian có thể thay đổi nếu scope\nphát sinh.', 566, bY + 84, 10, 'Regular', COLORS.textMuted);
    
    await drawText(previewPanel, 'c9 link', 'Xem chi tiết', 548, bY + 158, 11, 'SemiBold', COLORS.primary);

    // 8. Draw Bottom Control Panel (inside preview panel bottom: y=780, h=120)
    console.log('Drawing Bottom Control Panel & Stepper...');
    
    // Status text on left
    await drawText(previewPanel, 'status label', 'Trạng thái AI Suggestion', 40, 788, 11, 'Regular', COLORS.textLight);
    await drawText(previewPanel, 'status val', 'Chưa tạo job draft', 40, 804, 13, 'Bold', COLORS.textPrimary);
    
    // Action Buttons
    const saveBtn = await drawRect(previewPanel, 'Save Draft Action Button', 320, 788, 120, 36, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: saveBtn, color: COLORS.border, strokeWeight: 1 });
    await drawText(previewPanel, 'Save Draft Action Label', 'Save Draft', 352, 799, 13, 'Medium', COLORS.textMuted);
    
    const acceptBtn = await drawRect(previewPanel, 'Accept Draft Action Button', 452, 788, 150, 36, '#FFFFFF', 6);
    await call('set_strokes', { nodeId: acceptBtn, color: COLORS.primary, strokeWeight: 1 });
    await drawText(previewPanel, 'Accept Draft Action Label', 'Accept Draft', 492, 799, 13, 'SemiBold', COLORS.primary);
    
    // Publish Button (Indio/Gradient background)
    const pubBtn = await drawRect(previewPanel, 'Publish Job Action Button', 614, 788, 146, 36, COLORS.accentPurple, 6);
    await drawText(previewPanel, 'Publish Job Action Label', '🚀 Publish Job', 648, 799, 13, 'Bold', '#FFFFFF');
    
    // Stepper at the very bottom (y=846)
    await drawRect(previewPanel, 'Stepper Divider', 40, 836, 720, 1, COLORS.border);
    
    const steps = [
      { label: 'Bản nháp AI', active: false, checked: true },
      { label: 'Chỉnh sửa', active: true, checked: false },
      { label: 'Accept Draft', active: false, checked: false },
      { label: 'Publish', active: false, checked: false }
    ];
    
    let stepX = 40;
    for (const step of steps) {
      if (step.checked) {
        // Green checked circle
        await drawEllipse(previewPanel, `Step checked - ${step.label}`, stepX, 856, 16, 16, COLORS.cta);
        await drawText(previewPanel, `Step checked val - ${step.label}`, '✓', stepX + 4, 858, 10, 'Bold', '#FFFFFF');
        await drawText(previewPanel, `Step checked label - ${step.label}`, step.label, stepX + 24, 856, 12, 'SemiBold', COLORS.textPrimary);
      } else if (step.active) {
        // Active indicator (ring or filled blue circle)
        await drawEllipse(previewPanel, `Step active - ${step.label}`, stepX, 856, 16, 16, COLORS.primary);
        await drawText(previewPanel, `Step active inner - ${step.label}`, '●', stepX + 4, 858, 10, 'Bold', '#FFFFFF');
        await drawText(previewPanel, `Step active label - ${step.label}`, step.label, stepX + 24, 856, 12, 'SemiBold', COLORS.primary);
      } else {
        // Inactive indicator (grey circle)
        await drawEllipse(previewPanel, `Step inactive - ${step.label}`, stepX, 856, 16, 16, '#E2E8F0');
        await drawText(previewPanel, `Step inactive label - ${step.label}`, step.label, stepX + 24, 856, 12, 'Regular', COLORS.textLight);
      }
      
      if (step !== steps[steps.length - 1]) {
        // Draw connection line
        await drawRect(previewPanel, 'Step line', stepX + 116, 863, 40, 2, COLORS.border);
      }
      
      stepX += 180;
    }
    
    console.log('✓ Master Chat Dashboard screen successfully drawn in Figma!');
  } catch (error) {
    console.error('✗ Execution error during design generation:', error.message || error);
    process.exit(1);
  } finally {
    await manager.cleanup();
  }
}

main();
