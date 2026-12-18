import { StyleSheet, Platform } from 'react-native';
import { palette, TEXT_ON_PRIMARY } from '../../theme/palette';

/** Gaya layar Chat (dipisah dari ChatScreen.tsx). */
export const styles = StyleSheet.create({
  hubTabs: { flexDirection: 'row', paddingHorizontal: 8 },
  hubTab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  hubTabText: { fontSize: 14, fontWeight: '800', letterSpacing: 0.3 },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // WhatsApp Main Header
  waMainHeader: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    elevation: 4,
  },
  waTopTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  waBrandTitle: {
    color: TEXT_ON_PRIMARY,
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 6,
    letterSpacing: 0.2,
  },
  waSearchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waHeaderSearchInput: {
    flex: 1,
    color: TEXT_ON_PRIMARY,
    fontSize: 16,
    marginLeft: 8,
    paddingVertical: 4,
  },
  waBackTouch: {
    padding: 6,
    borderRadius: 8,
  },
  waHeaderAction: {
    padding: 8,
    borderRadius: 8,
  },

  // Filter Chips
  filterChipsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  waFilterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 8,
  },

  // WhatsApp Chat Row
  waChatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  waChatRowBody: {
    flex: 1,
    marginLeft: 13,
  },
  waChatRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waChatName: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  waChatDate: {
    fontSize: 12,
  },
  waChatRowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  waPreviewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  waPreviewText: {
    fontSize: 13.5,
    flexShrink: 1,
  },
  waRightIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  waUnreadBadge: {
    minWidth: 21,
    height: 21,
    borderRadius: 6.5,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waUnreadText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 12,
    fontWeight: '800',
  },

  // FAB
  waFab: {
    position: 'absolute',
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
  },

  // Room Header
  waRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 10,
    elevation: 4,
  },
  waRoomHeaderCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
  },
  waHeaderTitleBox: {
    flex: 1,
    marginLeft: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waRoomTitle: {
    color: TEXT_ON_PRIMARY,
    fontSize: 16.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  waRoomSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },

  // Messages Canvas
  messagesList: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 16,
  },
  dateChipWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    elevation: 1,
  },
  dateChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  msgRow: {
    maxWidth: '82%',
  },
  msgRowLeft: {
    alignSelf: 'flex-start',
  },
  msgRowRight: {
    alignSelf: 'flex-end',
  },
  waBubble: {
    borderRadius: 6,
    paddingHorizontal: 11,
    paddingTop: 7,
    paddingBottom: 6,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1.5,
  },
  senderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
    gap: 4,
  },
  waSenderName: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  waSenderRole: {
    fontSize: 12.5,
    textTransform: 'capitalize',
  },
  quotedBox: {
    borderLeftWidth: 4,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginBottom: 6,
  },
  quotedAuthor: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  quotedSnippet: {
    fontSize: 12,
    marginTop: 1,
  },
  chatImage: {
    width: 230,
    height: 230,
    borderRadius: 6,
    marginBottom: 5,
  },
  waMsgText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  waMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  waTimeText: {
    fontSize: 12.5,
  },

  scrollDownFab: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },

  // Reply Banner
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  replyBannerInner: {
    flex: 1,
    borderLeftWidth: 4,
    paddingLeft: 10,
  },
  replyBannerAuthor: {
    fontSize: 12,
    fontWeight: '800',
  },
  replyBannerText: {
    fontSize: 12,
    marginTop: 1,
  },

  // WhatsApp Pill Input Bar
  waInputOuter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 6,
    gap: 7,
  },
  waInputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 25,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    minHeight: 46,
    elevation: 2,
  },
  waTextInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 110,
    paddingVertical: 6,
  },
  pillIconBtn: {
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  waSendCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },

  // Empty States
  emptyListWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 90,
    gap: 10,
  },
  emptyListText: {
    fontSize: 14,
  },
  emptyRoomBox: {
    alignItems: 'center',
    marginTop: 36,
    paddingHorizontal: 24,
  },
  encryptionBanner: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 6,
  },
  emptyRoomText: {
    fontSize: 13,
    textAlign: 'center',
  },

  // Action Sheet
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
  },
  actionSheetPreview: {
    fontSize: 12.5,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  actionSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 14,
  },
  actionSheetText: {
    fontSize: 15.5,
    fontWeight: '600',
  },

  // Contacts & Group Info Modals
  fullModalWrap: {
    flex: 1,
  },
  contactSearchBox: {
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  contactSearchInput: {
    flex: 1,
    fontSize: 14,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactName: {
    fontSize: 15,
    fontWeight: '700',
  },
  contactSub: {
    fontSize: 12,
    marginTop: 1,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rolePillText: {
    fontSize: 12.5,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  infoHeroCard: {
    alignItems: 'center',
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoHeroName: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 10,
  },
  infoHeroSub: {
    fontSize: 13,
    marginTop: 3,
    textTransform: 'capitalize',
  },

  // Lightbox
  lightboxContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxClose: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  lightboxImage: {
    width: '100%',
    height: '85%',
  },
});
