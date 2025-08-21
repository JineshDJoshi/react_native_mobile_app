// import React from 'react';

// import { createStackNavigator } from '@react-navigation/stack';
// import { useSelector } from 'react-redux';

// import { RootState } from '@/redux/store';
// import { RootStackParamList } from '@/types';
// import { AuthNavigator } from './AuthNavigator';
// import { MainTabNavigator } from './MainTabNavigator';
// import { OnboardingScreen } from '@/screens/auth/OnboardingScreen';

// const Stack = createStackNavigator<RootStackParamList>();

// export const AppNavigator: React.FC = () => {
//   const { isAuthenticated, onboardingCompleted } = useSelector(
//     (state: RootState) => state.auth
//   );

//   return (
//     <Stack.Navigator
//       screenOptions={{
//         headerShown: false,
//         gestureEnabled: true,
//         cardStyleInterpolator: ({ current, layouts }) => ({
//           cardStyle: {
//             transform: [
//               {
//                 translateX: current.progress.interpolate({
//                   inputRange: [0, 1],
//                   outputRange: [layouts.screen.width, 0],
//                 }),
//               },
//             ],
//           },
//         }),
//       }}
//     >
//       {!onboardingCompleted ? (
//         <Stack.Screen name="Onboarding" component={OnboardingScreen} />
//       ) : !isAuthenticated ? (
//         <Stack.Screen name="Auth" component={AuthNavigator} />
//       ) : (
//         <Stack.Screen name="Main" component={MainTabNavigator} />
//       )}
//     </Stack.Navigator>
//   );
// };