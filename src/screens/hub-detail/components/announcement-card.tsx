import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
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
  resolveCommentPermissions,
  resolveStreamPermissions,
} from "./stream/stream-logic";
import {
  ANNOUNCEMENT_CARD_COLORS,
  announcementCardStyles as styles,
} from "./stream/announcement-card.styles";
import { AnnouncementCommentsSection } from "./stream/AnnouncementCommentsSection";
import { AnnouncementActionModals } from "./stream/AnnouncementActionModals";

interface Props {
  item: HubAnnouncementItem;
  currentUserId?: string;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  onCommentPress?: (item: HubAnnouncementItem) => void;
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
  onCommentPress,
  onAddComment,
  onEditComment,
  onDeleteComment,
  isAddingComment,
  onEditPress,
  onDeletePress,
}: Props) => {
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

  const isAnnouncementEdited = Boolean(
    item.updatedAt &&
      new Date(item.updatedAt).getTime() - new Date(item.createdAt).getTime() >
        2000,
  );

  const handleOpenMenu = () => {
    if (moreBtnRef.current) {
      moreBtnRef.current.measureInWindow((x, y, width, height) => {
        const windowWidth = Dimensions.get("window").width;
        const windowHeight = Dimensions.get("window").height;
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
  const links: LinkItem[] = Array.isArray(item.links) ? item.links : [];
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
    } else if (onCommentPress) {
      onCommentPress(item);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <View style={styles.userInfoRow}>
          {item.creator?.image ? (
            <Image
              source={{ uri: item.creator.image }}
              style={styles.avatarImage}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={styles.avatarFallbackSmall}>
              <Text style={styles.avatarTextSmall}>
                {item.creator?.name?.charAt(0)?.toUpperCase() || "U"}
              </Text>
            </View>
          )}
          <View>
            <Text style={styles.userName}>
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
              <Feather name="more-vertical" size={18} color="#64748b" />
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
                key={idx}
                style={styles.attachmentFilePill}
                onPress={() => openDocumentOrLink(att.url, att.name)}
                activeOpacity={0.75}
              >
                <Feather
                  name={isImg ? "image" : isPdf ? "file-text" : "paperclip"}
                  size={15}
                  color={isPdf ? "#ef4444" : "#0284c7"}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.attachmentFileName} numberOfLines={1}>
                  {att.name || `Attachment ${idx + 1}`}
                </Text>
                <Feather
                  name="external-link"
                  size={12}
                  color="#94a3b8"
                  style={{ marginLeft: 6 }}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {(item.attachedLinkUrl || links.length > 0) && (
        <View style={styles.linksContainer}>
          {item.attachedLinkUrl && (
            <TouchableOpacity
              style={styles.linkPill}
              onPress={() => {
                if (item.attachedLinkUrl) {
                  openDocumentOrLink(
                    item.attachedLinkUrl,
                    item.attachedLinkTitle || undefined,
                    true,
                  );
                }
              }}
              activeOpacity={0.7}
            >
              <Feather
                name="link-2"
                size={14}
                color="#2563eb"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.linkText} numberOfLines={1}>
                {item.attachedLinkTitle || item.attachedLinkUrl}
              </Text>
            </TouchableOpacity>
          )}
          {links.map((link: LinkItem, idx: number) => (
            <TouchableOpacity
              key={idx}
              style={styles.linkPill}
              onPress={() =>
                openDocumentOrLink(link.url, link.title || undefined, true)
              }
              activeOpacity={0.7}
            >
              <Feather
                name="link-2"
                size={14}
                color="#2563eb"
                style={{ marginRight: 8 }}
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
              />
              <Text style={styles.commentPillText}>
                {totalCommentsCount}{" "}
                {totalCommentsCount === 1 ? "Comment" : "Comments"}
              </Text>
            </View>
            <Feather
              name={isCommentsExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color="#64748b"
            />
          </TouchableOpacity>
          {permissions.canAddComment && (
            <TouchableOpacity
              onPress={handleOpenCommentInput}
              style={styles.commentActionIconBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add a comment"
            >
              <Feather name="edit-3" size={15} color="#64748b" />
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
