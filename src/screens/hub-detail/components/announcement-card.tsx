import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatDateTime12h } from "@/utils/date-formatter";
import { RichNoticeText } from "@/screens/notices/components/rich-notice-text";
import type {
  AttachmentItem,
  HubAnnouncementComment,
  HubAnnouncementItem,
  LinkItem,
} from "@/features/hubs/types";
import { openDocumentOrLink } from "./materials/file-actions";
import {
  isStreamEntryEdited,
  resolveCommentPermissions,
  resolveStreamPermissions,
} from "./stream/stream-logic";
import {
  ANNOUNCEMENT_CARD_COLORS,
  announcementCardStyles as styles,
} from "./stream/announcement-card.styles";
import { AnnouncementCommentsSection } from "./stream/AnnouncementCommentsSection";
import { AnnouncementActionModals } from "./stream/AnnouncementActionModals";
import { StreamAvatar } from "./stream/StreamAvatar";

interface Props {
  item: HubAnnouncementItem;
  currentUserId?: string;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  onAddComment?: (
    announcementId: string,
    content: string,
    parentId?: string | null,
  ) => Promise<boolean> | void;
  onEditComment?: (
    announcementId: string,
    commentId: string,
    content: string,
  ) => Promise<boolean> | void;
  onDeleteComment?: (
    announcementId: string,
    commentId: string,
  ) => Promise<boolean> | void;
  isAddingComment?: boolean;
  onEditPress?: (item: HubAnnouncementItem) => void;
  onDeletePress?: (item: HubAnnouncementItem) => void;
}

const AnnouncementCard = ({
  item,
  currentUserId,
  myRole,
  isTeacher,
  isCR,
  isArchived = false,
  isAdmin = false,
  onAddComment,
  onEditComment,
  onDeleteComment,
  isAddingComment,
  onEditPress,
  onDeletePress,
}: Props) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [isCommentsExpanded, setIsCommentsExpanded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTarget, setReplyTarget] = useState<{
    commentId: string;
    authorName: string;
  } | null>(null);
  const [editingComment, setEditingComment] = useState<{
    id: string;
    originalContent: string;
  } | null>(null);
  const [pendingDeleteCommentId, setPendingDeleteCommentId] = useState<
    string | null
  >(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuCoords, setMenuCoords] = useState<{ top: number; right: number }>({
    top: 0,
    right: 16,
  });
  const commentInputRef = useRef<TextInput>(null);
  const moreBtnRef = useRef<View>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const scheduleCommentFocus = useCallback(() => {
    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = setTimeout(() => {
      commentInputRef.current?.focus();
    }, 120);
  }, []);

  const permissions = resolveStreamPermissions({
    myRole,
    isTeacher,
    isCR,
    isAdmin,
    isArchived,
    currentUserId,
    creatorId: item.creatorId || item.creator?.id || null,
  });

  const getCommentPermissions = useCallback(
    (commentAuthorId: string | null, allowReply: boolean) =>
      resolveCommentPermissions({
        isReadOnly: permissions.isReadOnly,
        effectiveIsTeacher: permissions.effectiveIsTeacher,
        canReplyToComment: allowReply ? permissions.canReplyToComment : false,
        currentUserId,
        commentAuthorId,
      }),
    [
      permissions.isReadOnly,
      permissions.effectiveIsTeacher,
      permissions.canReplyToComment,
      currentUserId,
    ],
  );

  const handleOpenCommentInput = () => {
    if (!permissions.canAddComment) return;
    setIsCommentsExpanded(true);
    scheduleCommentFocus();
  };

  const handleStartReply = (commentId: string, authorName: string) => {
    if (!permissions.canReplyToComment) return;
    setEditingComment(null);
    setReplyTarget({ commentId, authorName });
    setIsCommentsExpanded(true);
    scheduleCommentFocus();
  };

  const handleStartEditComment = (commentId: string, text: string) => {
    if (permissions.isReadOnly) return;
    setReplyTarget(null);
    setEditingComment({ id: commentId, originalContent: text });
    setCommentText(text);
    setIsCommentsExpanded(true);
    scheduleCommentFocus();
  };

  const handleCancelEdit = () => {
    setEditingComment(null);
    setCommentText("");
  };

  const handleConfirmDeleteComment = (commentId: string) => {
    if (permissions.isReadOnly) return;
    setPendingDeleteCommentId(commentId);
  };

  const handleExecuteDeleteComment = async () => {
    if (!pendingDeleteCommentId) return;
    const targetId = pendingDeleteCommentId;
    const ok = await onDeleteComment?.(item.id, targetId);
    if (ok !== false) {
      setPendingDeleteCommentId(null);
    }
  };

  const canEditAnnouncement = permissions.canEditAnnouncement;
  const canDeleteAnnouncement = permissions.canDeleteAnnouncement;

  const isAnnouncementEdited = isStreamEntryEdited(
    item.createdAt,
    item.updatedAt,
  );

  const handleOpenMenu = () => {
    if (moreBtnRef.current) {
      moreBtnRef.current.measureInWindow((x, y, width, height) => {
        const menuHeight = 110;

        if (typeof y === "number" && !isNaN(y) && y > 0) {
          let top = y + height + 6;
          const right = Math.max(16, windowWidth - (x + width));
          if (top + menuHeight > windowHeight - 20) {
            top = Math.max(20, y - menuHeight - 6);
          }
          setMenuCoords({ top, right });
        } else {
          setMenuCoords({ top: 100, right: 16 });
        }
        setIsMenuOpen(true);
      });
    } else {
      setMenuCoords({ top: 100, right: 16 });
      setIsMenuOpen(true);
    }
  };

  const attachments: AttachmentItem[] = Array.isArray(item.attachments)
    ? item.attachments
    : [];
  const allLinks: LinkItem[] = [
    ...(item.attachedLinkUrl
      ? [{ url: item.attachedLinkUrl, title: item.attachedLinkTitle || undefined }]
      : []),
    ...(Array.isArray(item.links) ? item.links : []),
  ];
  const comments: HubAnnouncementComment[] = Array.isArray(item.comments)
    ? item.comments
    : [];

  const totalCommentsCount = comments.reduce(
    (acc: number, c: HubAnnouncementComment) =>
      acc + 1 + (Array.isArray(c.replies) ? c.replies.length : 0),
    0,
  );

  const handleSendComment = async () => {
    if (permissions.isReadOnly || isAddingComment) return;
    const text = commentText.trim();
    if (!text) return;

    if (editingComment) {
      if (onEditComment) {
        const ok = await onEditComment(item.id, editingComment.id, text);
        if (ok === false) return;
      }
      setEditingComment(null);
      setCommentText("");
      return;
    }

    const parentId = replyTarget?.commentId || null;
    if (onAddComment) {
      const ok = await onAddComment(item.id, text, parentId);
      if (ok === false) return;
      setCommentText("");
      setReplyTarget(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <View style={styles.userInfoRow}>
          <StreamAvatar
            imageUri={item.creator?.image}
            name={item.creator?.name || "U"}
            imageStyle={styles.avatarImage}
            placeholderStyle={styles.avatarFallbackSmall}
            textStyle={styles.avatarTextSmall}
            accessibilityLabel={`${item.creator?.name || "Faculty"} avatar`}
          />
          <View style={styles.userTextCol}>
            <Text style={styles.userName} numberOfLines={1}>
              {item.creator?.name || "Faculty"}
            </Text>
            <View style={styles.dateRow}>
              <Feather
                name="clock"
                size={11}
                color={ANNOUNCEMENT_CARD_COLORS.subtleText}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.dateText}>
                {formatDateTime12h(item.createdAt)}
                {isAnnouncementEdited && (
                  <Text style={styles.editedLabelText}> (Edited)</Text>
                )}
              </Text>
            </View>
          </View>
        </View>

        {(canEditAnnouncement || canDeleteAnnouncement) && (
          <View collapsable={false} ref={moreBtnRef}>
            <TouchableOpacity
              onPress={handleOpenMenu}
              style={styles.moreOptionsBtn}
              activeOpacity={0.6}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Announcement options"
            >
              <Feather name="more-vertical" size={18} color={colors.slate500} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <RichNoticeText content={item.content} style={styles.contentBody} />

      {attachments.length > 0 && (
        <View style={styles.attachmentsContainer}>
          {attachments.map((att: AttachmentItem, idx: number) => {
            const isImg =
              att.type?.includes("image") ||
              att.url?.match(/\.(jpg|jpeg|png|webp|gif)/i);
            const isPdf = att.type?.includes("pdf") || att.url?.match(/\.pdf/i);

            return (
              <TouchableOpacity
                key={`${att.url || att.name || "att"}-${idx}`}
                style={styles.attachmentFilePill}
                onPress={() => openDocumentOrLink(att.url, att.name)}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Open attachment ${att.name || idx + 1}`}
              >
                <Feather
                  name={isImg ? "image" : isPdf ? "file-text" : "paperclip"}
                  size={15}
                  color={
                    isPdf
                      ? colors.semantic.red.solid
                      : colors.semantic.sky.accent
                  }
                  style={{ marginRight: 8 }}
                  importantForAccessibility="no"
                />
                <Text style={styles.attachmentFileName} numberOfLines={1}>
                  {att.name || `Attachment ${idx + 1}`}
                </Text>
                <Feather
                  name="external-link"
                  size={12}
                  color={colors.slate500}
                  style={{ marginLeft: 6 }}
                  importantForAccessibility="no"
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {allLinks.length > 0 && (
        <View style={styles.linksContainer}>
          {allLinks.map((link: LinkItem, idx: number) => (
            <TouchableOpacity
              key={`${link.url || link.title || "link"}-${idx}`}
              style={styles.linkPill}
              onPress={() =>
                openDocumentOrLink(link.url, link.title || undefined, true)
              }
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Open reference link ${link.title || link.url}`}
            >
              <Feather
                name="link-2"
                size={14}
                color={colors.semantic.blue.accent}
                style={{ marginRight: 8 }}
                importantForAccessibility="no"
              />
              <Text style={styles.linkText} numberOfLines={1}>
                {link.title || link.url}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.commentFooterActions}>
          <TouchableOpacity
            style={styles.commentToggleBtn}
            onPress={() => setIsCommentsExpanded((prev) => !prev)}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${isCommentsExpanded ? "Hide" : "Show"} ${totalCommentsCount} comments`}
          >
            <View style={styles.commentPillLeft}>
              <Feather
                name="message-circle"
                size={14}
                color={ANNOUNCEMENT_CARD_COLORS.deepNavy}
                style={{ marginRight: 6 }}
                importantForAccessibility="no"
              />
              <Text
                style={styles.commentPillText}
                maxFontSizeMultiplier={1.25}
              >
                {totalCommentsCount}{" "}
                {totalCommentsCount === 1 ? "Comment" : "Comments"}
              </Text>
            </View>
            <Feather
              name={isCommentsExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.slate500}
              importantForAccessibility="no"
            />
          </TouchableOpacity>
          {permissions.canAddComment && (
            <TouchableOpacity
              onPress={handleOpenCommentInput}
              style={styles.commentActionIconBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add a comment"
            >
              <Feather
                name="edit-3"
                size={15}
                color={colors.slate500}
                importantForAccessibility="no"
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isCommentsExpanded && (
        <AnnouncementCommentsSection
          comments={comments}
          canAddComment={permissions.canAddComment}
          isArchived={isArchived}
          commentText={commentText}
          onChangeCommentText={setCommentText}
          commentInputRef={commentInputRef}
          replyTarget={replyTarget}
          editingComment={editingComment}
          isAddingComment={isAddingComment}
          onSendComment={handleSendComment}
          onCancelReply={() => setReplyTarget(null)}
          onCancelEdit={handleCancelEdit}
          onStartReply={handleStartReply}
          onStartEditComment={handleStartEditComment}
          onConfirmDeleteComment={handleConfirmDeleteComment}
          getCommentPermissions={getCommentPermissions}
        />
      )}

      <AnnouncementActionModals
        isMenuOpen={isMenuOpen}
        menuCoords={menuCoords}
        onCloseMenu={() => setIsMenuOpen(false)}
        canEditAnnouncement={canEditAnnouncement}
        canDeleteAnnouncement={canDeleteAnnouncement}
        onEdit={onEditPress ? () => onEditPress(item) : undefined}
        onDelete={onDeletePress ? () => onDeletePress(item) : undefined}
        isDeleteCommentOpen={Boolean(pendingDeleteCommentId)}
        isDeletingComment={isAddingComment}
        onCancelDeleteComment={() => setPendingDeleteCommentId(null)}
        onConfirmDeleteComment={handleExecuteDeleteComment}
      />
    </View>
  );
};

export default memo(AnnouncementCard);
