const announcementService = require('../../services/announcementService');
const asyncHandler = require('../../utils/asyncHandler');

const index = asyncHandler(async (req, res) => {
  const announcements = await announcementService.listPublished();
  res.render('tenant/announcements', { title: 'Pengumuman', announcements });
});

module.exports = { index };
