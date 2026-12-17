import React from 'react';
import {Text as NativeText, type TextProps} from 'react-native';
import {
  M3_TYPE,
  nativeScriptTypography,
  type M3TypeRole,
} from '../../theme/typography';

export const RawText = NativeText;

interface AppTextProps extends Omit<TextProps, 'role'> {
  role?: M3TypeRole;
}

const AppText = ({
  role = 'bodyMedium',
  style,
  children,
  ...props
}: AppTextProps) => (
  <NativeText
    {...props}
    style={[M3_TYPE[role], nativeScriptTypography(children), style]}>
    {children}
  </NativeText>
);

export default AppText;
