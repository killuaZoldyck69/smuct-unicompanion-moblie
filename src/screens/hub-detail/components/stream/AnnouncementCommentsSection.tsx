import React from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatCardDateTime } from "@/utils/date-formatter";
import type { HubAnnouncementComment } from "@/features/hubs/types";
import {
  isStreamEntryEdited,
  MAX_COMMENT_LENGTH,
  resolveCommentPermissions,
} from "./stream-logic";
import { announcementCardStyles as styles } from "./announcement-card.styles";
import { StreamAvatar } from "./StreamAvatar";

interface AnnouncementCommentsSectionProps {
  comments: HubAnnouncementComment[];
  canAddComment: boolean;
  isArchived: boolean;
  commentText: string;
  onChangeCommentText: (text: string) => void;
  commentInputRef: React.RefObject<TextInput | null>;
  replyTarget: { commentId: string; authorName: string } | null;
  editingComment: { id: string; originalContent: string } | null;
  isAddingComment?: boolean;
  onSendComment: () => void;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onStartReply: (commentId: string, authorName: string) => void;
  onStartEditComment: (commentId: string, content: string) => void;
  onConfirmDeleteComment: (commentId: string) => void;
  getCommentPermissions: (
    commentAuthorId: string | null,
    allowReply: boolean,
  ) => ReturnType<typeof resolveCommentPermissions>;
}

export function AnnouncementCommentsSection({
  comments,
  canAddComment,
  isArchived,
  commentText,
  onChangeCommentText,
  commentInputRef,
  replyTarget,
  editingComment,
  isAddingComment,
  onSendComment,
  onCancelReply,
  onCancelEdit,
  onStartReply,
  onStartEditComment,
  onConfirmDeleteComment,
  getCommentPermissions,
}: AnnouncementCommentsSectionProps) {
  return (
    <View style={styles.collapsibleCommentsSection}>
      {canAddComment ? (
        <View
          style={[
            styles.composerContainer,
            replyTarget && styles.composerContainerReplying,
            editingComment && styles.composerContainerEditing,
          ]}
        >
          {replyTarget && (
            <View style={styles.replyingBanner}>
              <View style={styles.replyingLeft}>
                <Feather
                  name="corner-down-right"
                  size={12}
                  color={colors.semantic.blue.accent}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.replyingText} numberOfLines={1}>
                  Replying to{" "}
                  <Text style={styles.replyAuthorHighlight}>
                    @{replyTarget.authorName}
                  </Text>
                </Text>
              </View>
              <TouchableOpacity
                onPress={onCancelReply}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel reply"
                style={styles.cancelReplyBtn}
              >
                <Feather name="x" size={14} color={colors.slate500} />
              </TouchableOpacity>
            </View>
          )}

          {editingComment && (
            <View style={styles.editingBanner}>
              <View style={styles.editingLeft}>
                <Feather
                  name="edit-2"
                  size={12}
                  color={colors.semantic.amber.accent}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.editingText} numberOfLines={1}>
                  Editing comment
                </Text>
              </View>
              <TouchableOpacity
                onPress={onCancelEdit}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel editing"
                style={styles.cancelReplyBtn}
              >
                <Feather name="x" size={14} color={colors.slate500} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.commentComposerRow}>
            <TextInput
              ref={commentInputRef}
              style={styles.commentInput}
              placeholder={
                editingComment
                  ? "Edit your comment..."
                  : replyTarget
                  ? `Reply to @${replyTarget.authorName}...`
                  : "Add a class comment..."
              }
              placeholderTextColor={colors.slate400}
              value={commentText}
              onChangeText={onChangeCommentText}
              multiline
              maxLength={MAX_COMMENT_LENGTH}
              accessible={true}
              accessibilityLabel={
                editingComment
                  ? "Edit your comment"
                  : replyTarget
                  ? `Reply to ${replyTarget.authorName}`
                  : "Add a class comment"
              }
            />
            <TouchableOpacity
              style={[
                styles.commentSendBtn,
                (!commentText.trim() || isAddingComment) &&
                  styles.commentSendBtnDisabled,
              ]}
              onPress={onSendComment}
              disabled={!commentText.trim() || isAddingComment}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                editingComment ? "Save edited comment" : "Post comment"
              }
            >
              {isAddingComment ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Feather
                  name={editingComment ? "check" : "send"}
                  size={14}
                  color={commentText.trim() ? colors.white : colors.slate500}
                  importantForAccessibility="no"
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.readOnlyCommentsBanner}>
          <Feather
            name={isArchived ? "archive" : "eye"}
            size={12}
            color={colors.slate500}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.readOnlyCommentsText}>
            {isArchived
              ? "Comments are closed on archived hubs."
              : "Viewing comments in read-only audit mode."}
          </Text>
        </View>
      )}

      {comments.length === 0 ? (
        <View style={styles.emptyCommentsBox}>
          <Feather
            name="message-square"
            size={15}
            color={colors.slate500}
            style={{ marginRight: 6 }}
            importantForAccessibility="no"
          />
          <Text style={styles.emptyCommentsText}>
            {canAddComment
              ? "No comments yet. Be the first to reply!"
              : "No comments yet."}
          </Text>
        </View>
      ) : (
        <View style={styles.commentsList}>
          {comments.map((c: HubAnnouncementComment, index: number) => {
            const authorRole = c.author?.hubs?.[0]?.role || c.author?.role;
            const isTeacher = authorRole === "TEACHER";
            const isCr = authorRole === "CR";
            const replies = Array.isArray(c.replies) ? c.replies : [];
            const commentPerms = getCommentPermissions(
              c.authorId || c.author?.id || null,
              true,
            );
            const isCommentEdited = isStreamEntryEdited(
              c.createdAt,
              c.updatedAt,
            );

            return (
              <View key={c.id || index} style={styles.commentContainer}>
                <View style={styles.commentRow}>
                  <StreamAvatar
                    imageUri={c.author?.image}
                    name={c.author?.name || "U"}
                    imageStyle={styles.commentAvatar}
                    placeholderStyle={styles.commentAvatarFallback}
                    textStyle={styles.commentAvatarText}
                    accessibilityLabel={`${c.author?.name || "Student"} avatar`}
                  />
                  <View style={styles.commentBubble}>
                    <View style={styles.commentHeaderRow}>
                      <Text style={styles.commentAuthorName} numberOfLines={1}>
                        {c.author?.name || "Student"}
                      </Text>
                      {isTeacher && (
                        <View
                          style={[styles.roleBadge, styles.roleBadgeTeacher]}
                        >
                          <Text
                            style={styles.roleBadgeTextTeacher}
                            maxFontSizeMultiplier={1.25}
                          >
                            Teacher
                          </Text>
                        </View>
                      )}
                      {isCr && (
                        <View style={[styles.roleBadge, styles.roleBadgeCr]}>
                          <Text
                            style={styles.roleBadgeTextCr}
                            maxFontSizeMultiplier={1.25}
                          >
                            CR
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.commentTextContent}>{c.content}</Text>

                    <View style={styles.commentBottomRow}>
                      <View style={styles.commentBottomActions}>
                        {commentPerms.canReply && (
                          <TouchableOpacity
                            style={styles.replyActionBtn}
                            onPress={() =>
                              onStartReply(c.id, c.author?.name || "Member")
                            }
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Reply to ${c.author?.name || "comment"}`}
                          >
                            <Feather
                              name="corner-down-right"
                              size={11}
                              color={colors.semantic.blue.accent}
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.replyActionText}>Reply</Text>
                          </TouchableOpacity>
                        )}
                        {commentPerms.canEdit && (
                          <TouchableOpacity
                            style={styles.commentActionIconBtn}
                            onPress={() => onStartEditComment(c.id, c.content)}
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel="Edit comment"
                          >
                            <Feather
                              name="edit-2"
                              size={12}
                              color={colors.slate500}
                            />
                          </TouchableOpacity>
                        )}
                        {commentPerms.canDelete && (
                          <TouchableOpacity
                            style={styles.commentActionIconBtn}
                            onPress={() => onConfirmDeleteComment(c.id)}
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel="Delete comment"
                          >
                            <Feather
                              name="trash-2"
                              size={12}
                              color={colors.semantic.red.solid}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text style={styles.commentBottomTimestamp}>
                        {formatCardDateTime(c.createdAt)}
                        {isCommentEdited && (
                          <Text style={styles.editedLabelText}> (Edited)</Text>
                        )}
                      </Text>
                    </View>
                  </View>
                </View>

                {replies.length > 0 && (
                  <View style={styles.repliesThread}>
                    {replies.map(
                      (reply: HubAnnouncementComment, rIdx: number) => {
                        const replyRole =
                          reply.author?.hubs?.[0]?.role || reply.author?.role;
                        const isReplyTeacher = replyRole === "TEACHER";
                        const isReplyCr = replyRole === "CR";
                        const replyPerms = getCommentPermissions(
                          reply.authorId || reply.author?.id || null,
                          false,
                        );
                        const isReplyEdited = isStreamEntryEdited(
                          reply.createdAt,
                          reply.updatedAt,
                        );

                        return (
                          <View
                            key={reply.id || rIdx}
                            style={styles.replyItemContainer}
                          >
                            <View
                              style={[
                                styles.replyConnectorBar,
                                isReplyTeacher &&
                                  styles.replyConnectorBarTeacher,
                                isReplyCr && styles.replyConnectorBarCr,
                              ]}
                            />
                            <View
                              style={[
                                styles.replyBubble,
                                isReplyTeacher && styles.replyBubbleTeacher,
                                isReplyCr && styles.replyBubbleCr,
                              ]}
                            >
                              <View style={styles.replyHeaderRow}>
                                <View style={styles.replyAuthorLeft}>
                                  <StreamAvatar
                                    imageUri={reply.author?.image}
                                    name={reply.author?.name || "U"}
                                    imageStyle={styles.replyAvatar}
                                    placeholderStyle={[
                                      styles.replyAvatarFallback,
                                      isReplyTeacher &&
                                        styles.replyAvatarFallbackTeacher,
                                      isReplyCr &&
                                        styles.replyAvatarFallbackCr,
                                    ]}
                                    textStyle={styles.replyAvatarText}
                                    accessibilityLabel={`${reply.author?.name || "Faculty / CR"} avatar`}
                                  />
                                  <Text
                                    style={styles.replyAuthorName}
                                    numberOfLines={1}
                                  >
                                    {reply.author?.name || "Faculty / CR"}
                                  </Text>
                                </View>

                                {isReplyTeacher && (
                                  <View
                                    style={[
                                      styles.roleBadge,
                                      styles.roleBadgeTeacher,
                                    ]}
                                  >
                                    <Text
                                      style={styles.roleBadgeTextTeacher}
                                      maxFontSizeMultiplier={1.25}
                                    >
                                      Teacher
                                    </Text>
                                  </View>
                                )}
                                {isReplyCr && (
                                  <View
                                    style={[
                                      styles.roleBadge,
                                      styles.roleBadgeCr,
                                    ]}
                                  >
                                    <Text
                                      style={styles.roleBadgeTextCr}
                                      maxFontSizeMultiplier={1.25}
                                    >
                                      CR
                                    </Text>
                                  </View>
                                )}
                              </View>

                              <Text style={styles.replyTextContent}>
                                {reply.content}
                              </Text>

                              <View style={styles.replyBottomRow}>
                                <View style={styles.replyBottomActions}>
                                  {replyPerms.canEdit && (
                                    <TouchableOpacity
                                      style={styles.commentActionIconBtn}
                                      onPress={() =>
                                        onStartEditComment(
                                          reply.id,
                                          reply.content,
                                        )
                                      }
                                      activeOpacity={0.7}
                                      hitSlop={{
                                        top: 6,
                                        bottom: 6,
                                        left: 6,
                                        right: 6,
                                      }}
                                      accessible={true}
                                      accessibilityRole="button"
                                      accessibilityLabel="Edit reply"
                                    >
                                      <Feather
                                        name="edit-2"
                                        size={11}
                                        color={colors.slate500}
                                      />
                                    </TouchableOpacity>
                                  )}
                                  {replyPerms.canDelete && (
                                    <TouchableOpacity
                                      style={styles.commentActionIconBtn}
                                      onPress={() =>
                                        onConfirmDeleteComment(reply.id)
                                      }
                                      activeOpacity={0.7}
                                      hitSlop={{
                                        top: 6,
                                        bottom: 6,
                                        left: 6,
                                        right: 6,
                                      }}
                                      accessible={true}
                                      accessibilityRole="button"
                                      accessibilityLabel="Delete reply"
                                    >
                                      <Feather
                                        name="trash-2"
                                        size={11}
                                        color={colors.semantic.red.solid}
                                      />
                                    </TouchableOpacity>
                                  )}
                                </View>
                                <Text style={styles.replyBottomTimestamp}>
                                  {formatCardDateTime(reply.createdAt)}
                                  {isReplyEdited && (
                                    <Text style={styles.editedLabelText}>
                                      {" "}
                                      (Edited)
                                    </Text>
                                  )}
                                </Text>
                              </View>
                            </View>
                          </View>
                        );
                      },
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
