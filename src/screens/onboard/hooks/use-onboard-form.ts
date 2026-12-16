import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  useOnboardStudent,
  useUpdateInitialProfileImage,
} from "@/features/auth/useAuth";
import { confirmLogout, performLogout } from "@/screens/profile/utils";
import { setStoredOnboardingState } from "@/services/session-storage";
import type {
  AcademicProgram,
  OnboardFormData,
  OnboardFormField,
} from "../types";
import { pickCompressedAvatar } from "../avatar-picker-helper";
import { sanitizeOnboardForm, parseOnboardApiError } from "../utils";

export function useOnboardForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const onboardMutation = useOnboardStudent();
  const updateImageMutation = useUpdateInitialProfileImage();
  const isMounted = useRef(true);
  const submittingRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, []);

  const [studentId, setStudentId] = useState("");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [program, setProgram] = useState("");
  const [batch, setBatch] = useState("");
  const [currentSemester, setCurrentSemester] = useState("");
  const [section, setSection] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [bloodGroup, setBloodGroup] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);

  const [errorField, setErrorField] = useState<OnboardFormField | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProgramModalVisible, setProgramModalVisible] = useState(false);
  const [isBloodGroupModalVisible, setBloodGroupModalVisible] = useState(false);

  const clearFieldError = useCallback((field: OnboardFormField) => {
    setErrorField((prev) => (prev === field ? null : prev));
  }, []);

  const updateTextField = useCallback(
    (
      setter: (text: string) => void,
      field: OnboardFormField,
      text: string,
    ) => {
      setter(text);
      clearFieldError(field);
    },
    [clearFieldError],
  );

  const handleStudentIdChange = useCallback(
    (text: string) => updateTextField(setStudentId, "studentId", text),
    [updateTextField],
  );
  const handleBatchChange = useCallback(
    (text: string) => updateTextField(setBatch, "batch", text),
    [updateTextField],
  );
  const handleSemesterChange = useCallback(
    (text: string) => updateTextField(setCurrentSemester, "currentSemester", text),
    [updateTextField],
  );
  const handleSectionChange = useCallback(
    (text: string) => updateTextField(setSection, "section", text),
    [updateTextField],
  );
  const handlePhoneNumberChange = useCallback(
    (text: string) => updateTextField(setPhoneNumber, "phoneNumber", text),
    [updateTextField],
  );

  const pickImage = useCallback(async () => {
    const result = await pickCompressedAvatar();
    if (result.status === "canceled") return;

    if (result.status === "error") {
      Toast.show({
        type: "error",
        text1: result.title,
        text2: result.message,
        visibilityTime: result.visibilityTime,
      });
      return;
    }

    setImageUri(result.uri);
    clearFieldError("image");
  }, [clearFieldError]);

  const handleSelectProgram = useCallback(
    (selected: AcademicProgram) => {
      setProgram(selected.name);
      setFaculty(selected.faculty);
      setDepartment(selected.department);
      setProgramModalVisible(false);
      clearFieldError("program");
    },
    [clearFieldError],
  );

  const handleSelectBloodGroup = useCallback(
    (value: string) => {
      setBloodGroup(value);
      setBloodGroupModalVisible(false);
      clearFieldError("bloodGroup");
    },
    [clearFieldError],
  );

  const scheduleRedirect = useCallback(
    (destination: "/(tabs)" | "/(auth)/login") => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = setTimeout(() => {
        if (isMounted.current) {
          router.replace(destination);
        }
      }, 1500);
    },
    [router],
  );

  const handleCompleteProfile = useCallback(async () => {
    if (submittingRef.current) return;

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2:
          "Please connect to the internet before completing your profile.",
      });
      return;
    }

    const formData: OnboardFormData = {
      studentId,
      faculty,
      department,
      program,
      batch,
      currentSemester,
      section,
      bloodGroup,
      phoneNumber,
      imageUri,
    };

    const validated = sanitizeOnboardForm(formData);
    if (validated.error) {
      setErrorField(validated.error.field);
      Toast.show({
        type: "error",
        text1: validated.error.title,
        text2: validated.error.message,
        visibilityTime: 4000,
      });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorField(null);
    try {
      await onboardMutation.mutateAsync(validated.payload);
      await setStoredOnboardingState(true);

      if (imageUri) {
        try {
          await updateImageMutation.mutateAsync(imageUri);
        } catch (uploadErr: unknown) {
          const parsedImgErr = parseOnboardApiError(uploadErr);
          Toast.show({
            type: "info",
            text1: "Profile Created (Photo Pending)",
            text2:
              parsedImgErr.message ||
              "Your profile setup completed! Your photo could not be uploaded right now, but you can add it anytime in profile settings.",
            visibilityTime: 5000,
          });
          if (isMounted.current) {
            router.replace("/(tabs)");
          }
          return;
        }
      }

      Toast.show({
        type: "success",
        text1: "Profile Completed!",
        text2: "Welcome to SMUCT UniCompanion!",
        visibilityTime: 3000,
      });
      if (isMounted.current) {
        router.replace("/(tabs)");
      }
    } catch (error: unknown) {
      const parsed = parseOnboardApiError(error);
      Toast.show({
        type: "error",
        text1: parsed.title,
        text2: parsed.message,
        visibilityTime: 4500,
      });

      if (parsed.isAlreadyOnboarded) {
        await setStoredOnboardingState(true);
        scheduleRedirect("/(tabs)");
      } else if (parsed.isSessionExpired) {
        scheduleRedirect("/(auth)/login");
      }
    } finally {
      submittingRef.current = false;
      if (isMounted.current) {
        setIsSubmitting(false);
      }
    }
  }, [
    isOnline,
    studentId,
    faculty,
    department,
    program,
    batch,
    currentSemester,
    section,
    bloodGroup,
    phoneNumber,
    imageUri,
    onboardMutation,
    updateImageMutation,
    router,
    scheduleRedirect,
  ]);

  const handleSignOut = useCallback(() => {
    confirmLogout(() => {
      void performLogout(router, queryClient);
    });
  }, [queryClient, router]);

  return {
    studentId,
    setStudentId,
    handleStudentIdChange,
    faculty,
    department,
    program,
    batch,
    setBatch,
    handleBatchChange,
    currentSemester,
    setCurrentSemester,
    handleSemesterChange,
    section,
    setSection,
    handleSectionChange,
    phoneNumber,
    setPhoneNumber,
    handlePhoneNumberChange,
    bloodGroup,
    imageUri,
    errorField,
    isSubmitting,
    isProgramModalVisible,
    setProgramModalVisible,
    isBloodGroupModalVisible,
    setBloodGroupModalVisible,
    pickImage,
    handleSelectProgram,
    handleSelectBloodGroup,
    handleCompleteProfile,
    handleSignOut,
  };
}
