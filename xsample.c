#include <stdio.h>

#define MAX_SIZE 10

void inputMatrix(int matrix[][MAX_SIZE], int rows, int cols) {
    printf("Enter elements of the matrix:\n");
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            scanf("%d", &matrix[i][j]);
        }
    }
}

void displayMatrix(int matrix[][MAX_SIZE], int rows, int cols) {
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            printf("%d ", matrix[i][j]);
        }
        printf("\n");
    }
}

void addMatrices(int matrix1[][MAX_SIZE], int matrix2[][MAX_SIZE], int result[][MAX_SIZE], int rows, int cols) {
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            result[i][j] = matrix1[i][j] + matrix2[i][j];
        }
    }
}

void multiplyMatrices(int matrix1[][MAX_SIZE], int matrix2[][MAX_SIZE], int result[][MAX_SIZE], int rows1, int cols1, int cols2) {
    for (int i = 0; i < rows1; i++) {
        for (int j = 0; j < cols2; j++) {
            result[i][j] = 0;
            for (int k = 0; k < cols1; k++) {
                result[i][j] += matrix1[i][k] * matrix2[k][j];
            }
        }
    }
}

int main() {
    int matrix1[MAX_SIZE][MAX_SIZE], matrix2[MAX_SIZE][MAX_SIZE], result[MAX_SIZE][MAX_SIZE];
    int rows1, cols1, rows2, cols2;
    int choice;

    printf("Matrix Operations Program\n");
    printf("1. Addition\n");
    printf("2. Multiplication\n");
    printf("Enter your choice (1 or 2): ");
    scanf("%d", &choice);

    if (choice == 1) {
        printf("Enter dimensions of matrices (rows cols): ");
        scanf("%d %d", &rows1, &cols1);
        rows2 = rows1;
        cols2 = cols1;

        printf("Matrix 1:\n");
        inputMatrix(matrix1, rows1, cols1);

        printf("Matrix 2:\n");
        inputMatrix(matrix2, rows2, cols2);

        addMatrices(matrix1, matrix2, result, rows1, cols1);

        printf("\nMatrix 1:\n");
        displayMatrix(matrix1, rows1, cols1);
        printf("\nMatrix 2:\n");
        displayMatrix(matrix2, rows2, cols2);
        printf("\nSum of matrices:\n");
        displayMatrix(result, rows1, cols1);

    } else if (choice == 2) {
        printf("Enter dimensions of first matrix (rows cols): ");
        scanf("%d %d", &rows1, &cols1);
        printf("Enter dimensions of second matrix (rows cols): ");
        scanf("%d %d", &rows2, &cols2);

        if (cols1 != rows2) {
            printf("Matrix multiplication not possible! Columns of first matrix must equal rows of second matrix.\n");
            return 1;
        }

        printf("Matrix 1:\n");
        inputMatrix(matrix1, rows1, cols1);

        printf("Matrix 2:\n");
        inputMatrix(matrix2, rows2, cols2);

        multiplyMatrices(matrix1, matrix2, result, rows1, cols1, cols2);

        printf("\nMatrix 1:\n");
        displayMatrix(matrix1, rows1, cols1);
        printf("\nMatrix 2:\n");
        displayMatrix(matrix2, rows2, cols2);
        printf("\nProduct of matrices:\n");
        displayMatrix(result, rows1, cols2);

    } else {
        printf("Invalid choice!\n");
    }

    return 0;
}
