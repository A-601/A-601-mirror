// // src/components/common/CardContainer.jsx
// // import { EditOutlined, HeartOutlined, ShareAltOutlined } from '@ant-design/icons';
// import {  Card, Flex } from 'antd';
// import { createStyles } from 'antd-style';

// const { Meta } = Card;

// const useStyles = createStyles(({ token }) => ({
//   root: {
//     width: "100%",
//     backgroundColor: token.colorBgContainer,
//     borderRadius: token.borderRadius,
//     boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
//     border: `1px solid ${token.colorBorderSecondary}`,
//     background : '#000000'
//   },
//   header: {
//     borderBottom: 'none',
//     paddingBottom: 8,
//   },
//   body: {
//     paddingTop: 0,
   
//   },
// }));

// const stylesCardFn = info => {
//   if (info.props.variant === 'outlined') {
//     return {
//       root: {
//         borderColor: '#FF0000',
//         boxShadow: '0 2px 8px #FF0000',
//         borderRadius: 8,
//       },
//       extra: {
//         color: '#696FC7',
//       },
//       title: {
//         fontSize: 16,
//         fontWeight: 500,
//         color: '#A7AAE1',
//       },
//     };
//   }
// };

// const stylesCardMeta = {
//   title: {
//     color: '#A7AAE1',
//   },
//   description: {
//     color: '#A7AAE1',
//   },
// };

// // const actions = [
// //   <HeartOutlined key="heart" style={{ color: '#ff6b6b' }} />,
// //   <ShareAltOutlined key="share" style={{ color: '#4ecdc4' }} />,
// //   <EditOutlined key="edit" style={{ color: '#45b7d1' }} />,
// // ];

// const CardContainer = ({ children }) => {
//   const { styles: classNames } = useStyles();

//   // sharedCardProps 정의 추가
//   const sharedCardProps = {
//     classNames,
    
//   };

//   // sharedCardMetaProps 정의 추가
//   const sharedCardMetaProps = {
    
//     description: 'This is the description',
//   };
 
//   return (
//     <Flex gap="middle">
//       <Card
//         {...sharedCardProps}
//         // title="Function Card"
//         styles={stylesCardFn}
//         // extra={
//         //   <Button type="link" styles={{ root: { color: '#A7AAE1' } }}>
//         //     More
//         //   </Button>
//         // }
//       >
//         <Meta 
//         //   {...sharedCardMetaProps} 
//           styles={stylesCardMeta} 
//           title="RoomList Test" 
//         />
//         <Meta 
//         //   {...sharedCardMetaProps} 
//           styles={stylesCardMeta} 
//           title="RoomList Test" 
//         />
//         <Meta 
//         //   {...sharedCardMetaProps} 
//           styles={stylesCardMeta} 
//           title="RoomList Test" 
//         />
//       </Card>
//     </Flex>
//   );
// };

// export default CardContainer;

// src/components/common/RoomListWrapper.jsx
import { createStyles } from 'antd-style';

const useStyles = createStyles(() => ({
  container: {
    width: '100%',
    maxWidth: '1200px',
    minWidth: '1000px',
    // backgroundColor: '#0a0a1a',
    borderRadius: '12px',
    padding: '24px',
    borderColor: '#FF0000',
    boxShadow: '0 2px 8px #FF0000',
    borderRadius: 8,
  },
}));

/**
 * 방 목록 전체를 감싸는 컨테이너
 */
const RoomListWrapper = ({ children }) => {
  const { styles } = useStyles();

  return (
    <div className={styles.container}>
      {children}
    </div>
  );
};

export default RoomListWrapper;